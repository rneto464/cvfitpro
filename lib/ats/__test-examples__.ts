/**
 * Test Examples for ATS Analysis System
 * Use these to validate the improvements
 *
 * To test manually, import these into your application and run analysis
 */

export const TEST_RESUMES = {
  // Test 1: Portuguese resume with accented characters
  portugueseWithAccents: `
João da Silva
Email: joao.silva@email.com | Telefone: (11) 98765-4321

RESUMO
Desenvolvedor Full-Stack com 5+ anos de experiência em desenvolvimento web.
Especializado em React, Node.js e cloud computing.

EXPERIÊNCIA PROFISSIONAL

Desenvolvedor Sênior | TechCorp Brasil
Janeiro de 2020 - Atual
• Desenvolveu e implementou 15+ aplicações web usando React e TypeScript
• Gerenciou equipe de 5 desenvolvedores, aumentando a produtividade em 40%
• Reduziu o tempo de carregamento em 60% através de otimização de performance
• Implementou CI/CD com Docker e Kubernetes, automatizando deploys

Desenvolvedor Pleno | StartupXYZ
06/2018 - 12/2019
• Criou APIs RESTful usando Node.js e Express
• Implementou autenticação e autorização com JWT
• Trabalhou com MongoDB e PostgreSQL
• Aumentou a base de usuários de 1.000 para 50.000+

EDUCAÇÃO
Bacharelado em Ciência da Computação | USP
2014 - 2018

CERTIFICAÇÕES
• AWS Certified Solutions Architect
• Scrum Master Certified

HABILIDADES TÉCNICAS
• Linguagens: JavaScript, TypeScript, Python
• Frontend: React, Next.js, Vue.js
• Backend: Node.js, Express, Django
• Databases: PostgreSQL, MongoDB, Redis
• Cloud: AWS, Docker, Kubernetes
• Ferramentas: Git, GitHub, Jira

HABILIDADES COMPORTAMENTAIS
Liderança, Comunicação, Trabalho em Equipe, Resolução de Problemas
  `,

  // Test 2: English resume with various date formats
  englishWithVariousDateFormats: `
Jane Smith
jane.smith@email.com | (555) 123-4567

PROFESSIONAL SUMMARY
Full-Stack Software Engineer with 7+ years building scalable web applications.
Proven track record of delivering high-impact projects.

PROFESSIONAL EXPERIENCE

Senior Software Engineer | Tech Giants Inc.
Jan 2020 - Present
• Led development of microservices architecture serving 2M+ daily users
• Increased system performance by 75% through optimization initiatives
• Managed team of 8 engineers, delivered 20+ features on schedule
• Implemented automated testing, reducing bugs by 45%

Software Engineer | Innovation Labs
2017 - 2019
• Developed RESTful APIs using Python and Django
• Built responsive frontend with React and Redux
• Optimized database queries, improving response time by 50%
• Collaborated with cross-functional teams of 15+ members

Junior Developer | WebDev Solutions
06/2016 - 12/2016
• Created responsive websites using HTML, CSS, JavaScript
• Worked with Git for version control
• Participated in agile development process

EDUCATION
Master of Science in Computer Science | MIT
2014 - 2016

Bachelor of Science in Software Engineering | Stanford University
2010 - 2014

CERTIFICATIONS
• Google Cloud Professional Architect
• Microsoft Certified: Azure Developer

TECHNICAL SKILLS
Languages: JavaScript, TypeScript, Python, Java, Go
Frameworks: React, Angular, Vue, Django, Flask, Spring Boot
Databases: PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch
Cloud: AWS, Azure, GCP
DevOps: Docker, Kubernetes, Jenkins, Terraform, CI/CD
Tools: Git, GitHub, GitLab, Jira, Confluence

SOFT SKILLS
Leadership, Communication, Problem Solving, Teamwork, Critical Thinking
  `,

  // Test 3: Poorly formatted resume (should get low score)
  poorlyFormatted: `
Maria Santos
maria@email.com

Trabalhei em várias empresas de tecnologia nos últimos anos.
Tenho experiência com programação e gosto de trabalhar em equipe.
Formada em computação.

Empresas onde trabalhei:
ABC Tech
XYZ Sistemas
Outra Empresa

Sei usar:
JavaScript
Python
Banco de dados
  `,

  // Test 4: Well-formatted but missing keywords
  missingKeywords: `
Robert Johnson
robert.johnson@email.com | (555) 987-6543

OBJECTIVE
Seeking a challenging position in software development.

WORK EXPERIENCE

Software Developer | Generic Company
2019 - Present
• Write code for various projects
• Attend team meetings
• Fix bugs when they appear
• Help colleagues with tasks

Intern | Another Company
2018 - 2019
• Learned about programming
• Shadowed senior developers
• Completed assigned tasks

EDUCATION
Bachelor of Science in Computer Science
University of Somewhere, 2018

SKILLS
Hardworking, Team Player, Fast Learner, Organized
  `,

  // Test 5: Achievement-heavy resume (should score well)
  achievementHeavy: `
Carlos Mendes
carlos.mendes@email.com | (21) 99999-8888

RESUMO EXECUTIVO
Líder Técnico com 10+ anos transformando desafios em soluções escaláveis.
Especialista em arquitetura de sistemas distribuídos e cloud native.

EXPERIÊNCIA PROFISSIONAL

Tech Lead | CloudTech Innovations
Mar 2021 - Atual
• Arquitetei e implementei microservices platform processando 10M+ requisições/dia
• Liderou migração para AWS, reduzindo custos operacionais em $500K/ano (35%)
• Gerenciou equipe de 12 engenheiros, entregando 30+ features por quarter
• Aumentou code coverage de 45% para 92% implementando cultura de testes
• Reduziu tempo de deploy de 4h para 15min com CI/CD automatizado
• Mentoreou 8 desenvolvedores júnior, 6 promovidos para níveis sênior

Senior Software Architect | DataSystems Corp
Jan 2018 - Fev 2021
• Desenvolveu plataforma analytics processando 500GB+ dados diários
• Otimizou pipeline ETL, melhorando performance em 300%
• Implementou data lake na AWS (S3, Glue, Athena, Redshift)
• Criou dashboard real-time para 1000+ usuários empresariais
• Reduziu latência de queries de 30s para 2s através de otimizações
• Estabeleceu práticas DevOps, aumentando deployment frequency em 10x

Full-Stack Developer | WebApps Agency
Jul 2014 - Dez 2017
• Construiu 25+ aplicações web para clientes Fortune 500
• Aumentou velocidade de páginas em 80% com otimizações frontend
• Implementou autenticação OAuth2 para 100K+ usuários
• Desenvolveu APIs RESTful com 99.9% uptime
• Treinou 5 desenvolvedores em React e Node.js best practices

EDUCAÇÃO
Mestrado em Engenharia de Software | UNICAMP
2012 - 2014

Bacharelado em Ciência da Computação | UFMG
2008 - 2012

CERTIFICAÇÕES
• AWS Certified Solutions Architect - Professional
• Certified Kubernetes Administrator (CKA)
• Google Cloud Professional Cloud Architect
• Scrum Master (CSM)

HABILIDADES TÉCNICAS
Languages: JavaScript, TypeScript, Python, Go, Java
Frontend: React, Next.js, Vue.js, Angular, Redux, GraphQL
Backend: Node.js, Express, NestJS, Django, Flask, Spring Boot
Databases: PostgreSQL, MySQL, MongoDB, Redis, Elasticsearch, DynamoDB
Cloud: AWS (EC2, S3, Lambda, RDS, ECS, EKS), Azure, GCP
DevOps: Docker, Kubernetes, Jenkins, GitLab CI, Terraform, Ansible
Data: Apache Spark, Kafka, Airflow, Hadoop
Testing: Jest, Cypress, Selenium, Pytest
Tools: Git, GitHub, Jira, Confluence, Datadog, New Relic

PROJETOS DESTACADOS
• Open Source Contributor - React ecosystem (5K+ stars)
• Technical Speaker - 10+ conferences nacionais e internacionais
• Blog Técnico - 50K+ leitores mensais

HABILIDADES COMPORTAMENTAIS
Liderança Técnica, Comunicação Executiva, Mentoria, Pensamento Estratégico,
Resolução de Problemas Complexos, Gestão de Stakeholders, Inovação
  `,
};

export const TEST_JOB_DESCRIPTIONS = {
  // Job 1: Senior Full-Stack Developer (Portuguese)
  seniorFullStackPT: `
Vaga: Desenvolvedor Full-Stack Sênior

Requisitos:
• 5+ anos de experiência em desenvolvimento web
• Forte experiência com React e Node.js
• Experiência com cloud computing (AWS, Azure ou GCP)
• Conhecimento de Docker e Kubernetes
• Experiência com bancos de dados SQL e NoSQL (PostgreSQL, MongoDB)
• Familiaridade com práticas CI/CD
• Inglês intermediário

Diferenciais:
• Experiência liderando times
• Certificações em cloud (AWS, Azure, GCP)
• Conhecimento de TypeScript
• Experiência com microservices

Responsabilidades:
• Desenvolver e manter aplicações web escaláveis
• Implementar melhores práticas de código e testes
• Participar de code reviews
• Mentorar desenvolvedores júnior
• Colaborar com equipes de produto e design
  `,

  // Job 2: Tech Lead (English)
  techLeadEN: `
Position: Technical Lead - Cloud Platform

Required Qualifications:
• 7+ years of software engineering experience
• 2+ years in technical leadership role
• Strong expertise in React, Node.js, and TypeScript
• Extensive experience with AWS (EC2, S3, Lambda, RDS, EKS)
• Proficiency with Docker and Kubernetes
• Experience with microservices architecture
• Strong knowledge of PostgreSQL and MongoDB
• CI/CD pipeline implementation experience

Preferred Qualifications:
• AWS Certified Solutions Architect
• Experience with serverless architecture
• Knowledge of GraphQL
• Open source contributions
• Experience mentoring engineers

Responsibilities:
• Lead team of 8-10 engineers
• Design and implement scalable cloud architecture
• Establish engineering best practices
• Conduct technical interviews
• Collaborate with product management
• Drive technical decision-making
• Manage project delivery and timelines
  `,

  // Job 3: Junior Developer (should mismatch with senior resumes)
  juniorDeveloper: `
Position: Junior Web Developer

Requirements:
• Bachelor's degree in Computer Science or related field
• 0-2 years of professional experience
• Knowledge of HTML, CSS, JavaScript
• Basic understanding of React or Vue
• Familiarity with Git
• Good communication skills

Nice to Have:
• Internship experience
• Personal projects or portfolio
• Knowledge of responsive design
• Basic SQL knowledge

Responsibilities:
• Develop web pages under supervision
• Fix bugs in existing applications
• Participate in code reviews
• Learn from senior developers
• Write documentation
  `,

  // Job 4: Data Engineer (different domain)
  dataEngineer: `
Position: Senior Data Engineer

Requirements:
• 5+ years in data engineering
• Strong Python and SQL skills
• Experience with Apache Spark and Kafka
• AWS data services (S3, Glue, Athena, Redshift)
• ETL pipeline development
• Data warehouse design
• Strong understanding of data modeling

Preferred:
• PySpark expertise
• Airflow or similar orchestration tools
• Snowflake or BigQuery experience
• Real-time data processing
• Machine learning pipeline experience

Responsibilities:
• Design and build data pipelines
• Optimize data warehouse performance
• Implement data quality frameworks
• Collaborate with data scientists
• Ensure data security and compliance
  `,
};

/**
 * Usage Example:
 *
 * import { analyzeResume } from '@/lib/ats/analyzer';
 * import { TEST_RESUMES, TEST_JOB_DESCRIPTIONS } from '@/lib/ats/__test-examples__';
 *
 * const result = await analyzeResume(
 *   TEST_RESUMES.portugueseWithAccents,
 *   TEST_JOB_DESCRIPTIONS.seniorFullStackPT
 * );
 *
 * console.log('Score:', result.score);
 * console.log('Match Rate:', result.keyword_analysis.matchRate);
 * console.log('Recommendations:', result.recommendations);
 */

/**
 * Expected Results Guide:
 *
 * Test 1: portugueseWithAccents + seniorFullStackPT
 * - Should score 70-85
 * - All accented characters should match
 * - Date formats should be detected
 * - Technical keywords should match
 *
 * Test 2: englishWithVariousDateFormats + techLeadEN
 * - Should score 80-95
 * - All date formats should be parsed
 * - Leadership experience should be recognized
 * - Certifications should match
 *
 * Test 3: poorlyFormatted + seniorFullStackPT
 * - Should score <40
 * - Multiple format issues detected
 * - Missing sections flagged
 * - No bullet points warning
 *
 * Test 4: missingKeywords + seniorFullStackPT
 * - Should score 30-50
 * - Low keyword match rate
 * - Missing technical skills
 * - No quantifiable achievements
 *
 * Test 5: achievementHeavy + techLeadEN
 * - Should score 90+
 * - High keyword match
 * - Multiple quantifiable achievements detected
 * - Action verbs recognized
 * - Leadership indicators found
 */
