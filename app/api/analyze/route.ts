import { NextRequest, NextResponse } from "next/server";
import { parseResume, ResumeParseError } from "@/lib/parsers";
import { analyzeResumeHybrid } from "@/lib/ats/hybrid-analyzer";
import { supabase } from "@/lib/db/supabase";
import { currentUser } from "@clerk/nextjs/server";

export const maxDuration = 30; // Maximum execution time: 30 seconds

export async function POST(request: NextRequest) {
  try {
    // Parse FormData
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const jobDescription = formData.get("jobDescription") as string | null;

    // Validate inputs
    if (!file) {
      return NextResponse.json(
        { error: "Arquivo do currículo é obrigatório" },
        { status: 400 }
      );
    }

    if (!jobDescription || jobDescription.trim().length < 50) {
      return NextResponse.json(
        {
          error:
            "Descrição da vaga é obrigatória (mínimo 50 caracteres)",
        },
        { status: 400 }
      );
    }

    // Step 1: Parse the resume file
    let resumeText: string;
    let fileType: "pdf" | "docx";

    try {
      const parseResult = await parseResume(file);
      resumeText = parseResult.text;
      fileType = parseResult.fileType;
    } catch (error) {
      if (error instanceof ResumeParseError) {
        return NextResponse.json(
          {
            error: error.message,
            code: error.code,
          },
          { status: 400 }
        );
      }

      console.error("Error parsing resume:", error);
      return NextResponse.json(
        {
          error: "Erro ao processar arquivo. Tente novamente.",
        },
        { status: 500 }
      );
    }

    // Step 2: Analyze the resume (Hybrid: Python backend or local fallback)
    let analysisResult;

    try {
      analysisResult = await analyzeResumeHybrid(resumeText, jobDescription);
      
      // Log which backend was used
      console.log(`✅ Analysis completed using ${analysisResult.backend} backend`);
    } catch (error) {
      console.error("Error analyzing resume:", error);
      return NextResponse.json(
        {
          error:
            error instanceof Error
              ? error.message
              : "Erro ao analisar currículo. Tente novamente.",
        },
        { status: 500 }
      );
    }

    // Step 3: Save to database (non-blocking, optional)
    // Don't await this - let it run in background
    saveAnalysisToDatabase(
      resumeText,
      jobDescription,
      analysisResult,
      fileType
    ).catch((error) => {
      console.error("Error saving to database:", error);
      // Don't fail the request if database save fails
    });

    // Step 4: Return result
    return NextResponse.json({
      success: true,
      data: analysisResult,
      backend: analysisResult.backend, // Indicate which backend was used
    });
  } catch (error) {
    console.error("Unexpected error in /api/analyze:", error);
    return NextResponse.json(
      {
        error: "Erro inesperado. Por favor, tente novamente.",
      },
      { status: 500 }
    );
  }
}

/**
 * Save analysis to database (non-blocking)
 */
async function saveAnalysisToDatabase(
  resumeText: string,
  jobDescription: string,
  analysisResult: Awaited<ReturnType<typeof analyzeResumeHybrid>>,
  fileType: "pdf" | "docx"
) {
  try {
    // Get current user (may be null in dev mode)
    const clerkUser = await currentUser();

    // If no user, skip saving
    if (!clerkUser) {
      console.log("No authenticated user - skipping database save");
      return;
    }

    // Check if user exists in database
    const { data: user } = await supabase
      .from("users")
      .select("id")
      .eq("clerk_id", clerkUser.id)
      .single();

    if (!user) {
      console.log("User not found in database - skipping save");
      return;
    }

    // Insert analysis
    const { error } = await supabase.from("analyses").insert({
      user_id: user.id,
      resume_text: resumeText.substring(0, 10000), // Limit to 10k chars
      job_description: jobDescription.substring(0, 5000), // Limit to 5k chars
      score: analysisResult.score,
      keyword_matches: analysisResult.keyword_analysis.matches.map((m) => ({
        term: m.term,
        category: m.category,
        importance: m.importance,
      })),
      missing_keywords: analysisResult.missing_keywords,
      recommendations: analysisResult.recommendations,
      file_type: fileType,
      languages_match: analysisResult.languages_match,
      resume_language: analysisResult.resume_language,
      job_language: analysisResult.job_language,
    });

    if (error) {
      console.error("Error inserting analysis:", error);
    }
  } catch (error) {
    console.error("Error in saveAnalysisToDatabase:", error);
  }
}
