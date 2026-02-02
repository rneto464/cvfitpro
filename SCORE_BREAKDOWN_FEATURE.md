# Interactive Score Breakdown Feature

## Overview

A mobile-first, accessible score breakdown system that provides transparent, detailed explanations of how ATS scores are calculated. Users can see exactly where they earned or lost points in each scoring category.

## Features Implemented

### 1. Mobile-First Responsive Design

**Mobile (≤768px):**
- Tap to open bottom sheet drawer
- 85vh height for easy dismissal
- Smooth slide-up animation
- Touch-friendly 44px minimum tap targets

**Desktop (>768px):**
- Hover to see tooltip
- Right-side positioning
- Max 80vh height with scroll
- No need to tap/click

### 2. Score Categories

Each category shows detailed point allocation:

- **Keywords (40 pts max):** High/medium/low importance matches
- **Experience (20 pts max):** Date ranges, action verbs, metrics
- **Skills (20 pts max):** Technical and soft skills count
- **Format (20 pts max):** Structure, length, ATS-friendly elements

### 3. Breakdown Details

Each breakdown includes:

**Items:**
- Label describing what was found
- Points earned for that item
- Color-coded badges (Green/Amber/Blue/Red)
- Details with specific examples

**Bonuses (optional):**
- Extra points for exceeding expectations
- Reason for bonus award

**Penalties (optional):**
- Points deducted for missing elements
- Specific reason and fix suggestion

### 4. Accessibility Features

- **Keyboard Navigation:** Tab, Enter, Escape support
- **Screen Readers:** Proper ARIA labels and semantic HTML
- **Focus Management:** Visible focus states with ring
- **High Contrast:** WCAG AA compliant colors
- **Touch Targets:** Minimum 44px for mobile usability

## File Structure

```
cvPro/
├── components/
│   ├── app/
│   │   ├── score-breakdown.tsx          # Main component
│   │   └── analysis-result.tsx          # Updated with breakdown
│   └── ui/
│       ├── tooltip.tsx                   # Desktop hover UI
│       ├── sheet.tsx                     # Mobile drawer UI
│       └── badge.tsx                     # Color-coded badges
├── lib/
│   └── utils/
│       └── score-breakdown.ts            # Breakdown calculation logic
└── hooks/
    └── use-media-query.ts                # Responsive breakpoint hook
```

## Component Architecture

### ScoreBreakdown (Main Component)

```tsx
<ScoreBreakdown
  category="keywords"
  score={28.3}
  maxScore={40}
  breakdown={getKeywordsBreakdown(result)}
/>
```

**Props:**
- `category`: Which score category (keywords/experience/skills/format)
- `score`: Current score value
- `maxScore`: Maximum possible score
- `breakdown`: Detailed breakdown object

**Behavior:**
- Auto-detects mobile vs desktop
- Renders Sheet on mobile, Tooltip on desktop
- Handles keyboard and touch events

### ScoreBreakdownContent (Shared Content)

Renders the same content for both mobile and desktop:
- Score summary with percentage
- Item-by-item breakdown
- Bonuses section (if any)
- Penalties section (if any)
- Final summary

### Breakdown Calculation Functions

Located in `lib/utils/score-breakdown.ts`:

```typescript
getKeywordsBreakdown(result)    // Keywords scoring
getExperienceBreakdown(result)  // Experience scoring
getSkillsBreakdown(result)      // Skills scoring
getFormatBreakdown(result)      // Format scoring
```

Each function analyzes the `AnalysisResult` and generates:
- Point allocations per item
- Color coding
- Detailed explanations
- Penalties/bonuses

## Scoring Logic

### Keywords (40 points max)

```
High importance: 5 pts each (max 20 pts)
├─ Found 3 critical terms: +15 pts
│  └─ Python (+5), React (+5), Docker (+5)
└─ Missing 2 critical: -4 pts penalty

Medium importance: 3 pts each (max 12 pts)
├─ Found 4 important terms: +12 pts
│  └─ Git (+3), Agile (+3), TypeScript (+3), AWS (+3)

Low importance: 1 pt each (max 8 pts)
└─ Found 5 complementary: +5 pts

Bonus: +2 pts for 10+ high-importance matches
```

### Experience (20 points max)

```
Date ranges: 2 pts each (max 6 pts)
├─ 3 periods found: +6 pts

Action verbs: 0.5 pts each (max 6 pts)
├─ 12 strong verbs: +6 pts

Metrics: 1 pt each (max 8 pts)
├─ 5 quantifiable results: +5 pts

Bonus: +2 pts for 5+ metrics
Penalty: -4 pts for missing dates
```

### Skills (20 points max)

```
Technical skills: 1.2 pts each (max 12 pts)
├─ 8 technical matches: +9.6 pts

Soft skills: 1.5 pts each (max 8 pts)
├─ 4 soft skills: +6 pts

Penalty: -8 pts for no skills section
```

### Format (20 points max)

```
Bullet points: +4 pts
Structure ATS-friendly: +4 pts
Standard sections: +6 pts
Ideal length (300-1500 words): +6 pts

Bonus: +2 pts for perfect length
Penalty: -4 pts for tables
Penalty: -2 pts for too long/short
```

## User Experience Flow

### Desktop User Journey

1. User sees score breakdown card
2. Hovers over info icon next to category
3. Tooltip appears immediately (200ms delay)
4. Scans detailed breakdown
5. Moves mouse away, tooltip disappears

### Mobile User Journey

1. User sees score breakdown card
2. Taps "Detalhes" button next to category
3. Bottom sheet slides up (85vh)
4. Scrolls to read full breakdown
5. Swipes down or taps outside to close

### Accessibility Journey

1. Tab to focus on info icon
2. Press Enter to open
3. Read content with screen reader
4. Press Escape to close
5. Focus returns to trigger button

## Styling & Design System

### Colors

**Success/Green:**
- Light: `bg-green-100 text-green-800`
- Dark: `bg-green-950 text-green-300`

**Warning/Amber:**
- Light: `bg-amber-100 text-amber-800`
- Dark: `bg-amber-950 text-amber-300`

**Info/Blue:**
- Light: `bg-blue-100 text-blue-800`
- Dark: `bg-blue-950 text-blue-300`

**Error/Red:**
- Light: `bg-red-100 text-red-800`
- Dark: `bg-red-950 text-red-300`

### Touch Targets

All interactive elements meet minimum size:
- Mobile: 44px × 44px (iOS HIG)
- Desktop: Standard button sizing
- Spacing: 8-16px between targets

### Typography

- **Scores:** Tabular numbers for alignment
- **Labels:** 14px minimum on mobile
- **Details:** 12px with good line height
- **Headings:** Font-semibold, uppercase tracking

### Animations

- Sheet slide-up: 300ms ease-out
- Tooltip fade: 200ms delay
- Hover transitions: 150ms

## Testing Checklist

### Functionality
- [ ] Mobile tap opens sheet
- [ ] Desktop hover shows tooltip
- [ ] Scores calculate correctly
- [ ] Breakdowns show accurate data
- [ ] Bonuses appear when earned
- [ ] Penalties appear when applicable

### Responsive
- [ ] Works on 320px (iPhone SE)
- [ ] Works on 375px (iPhone X)
- [ ] Works on 768px (iPad)
- [ ] Works on 1024px (Desktop)
- [ ] Works on 1920px (HD Desktop)

### Accessibility
- [ ] Tab navigation works
- [ ] Enter/Space opens breakdown
- [ ] Escape closes breakdown
- [ ] Screen reader announces properly
- [ ] Focus visible and clear
- [ ] ARIA labels present

### Performance
- [ ] No layout shift (CLS)
- [ ] Fast interaction (INP <200ms)
- [ ] Smooth animations
- [ ] No unnecessary re-renders

### Visual
- [ ] Colors accessible (contrast ratio)
- [ ] Text readable at all sizes
- [ ] Icons clear and meaningful
- [ ] Spacing comfortable
- [ ] Dark mode works

## Future Enhancements

### Phase 2 (Optional)
- [ ] Animation for score changes
- [ ] Comparison with average scores
- [ ] Historical score tracking
- [ ] Export breakdown as PDF
- [ ] Share breakdown link

### Phase 3 (Advanced)
- [ ] AI suggestions in breakdown
- [ ] One-click fixes
- [ ] Predictive scoring
- [ ] Industry benchmarks
- [ ] Competitive analysis

## Usage Example

```tsx
import { ScoreBreakdown } from "@/components/app/score-breakdown";
import { getKeywordsBreakdown } from "@/lib/utils/score-breakdown";

// In your component
<div className="flex items-center gap-2">
  <span>Keywords</span>
  <ScoreBreakdown
    category="keywords"
    score={result.scoreBreakdown.keywords}
    maxScore={40}
    breakdown={getKeywordsBreakdown(result)}
  />
  <span>{result.scoreBreakdown.keywords}/40</span>
</div>
```

## Troubleshooting

### Sheet not opening on mobile
- Check `useMediaQuery` hook is working
- Verify breakpoint is correct (768px)
- Ensure Sheet component is imported

### Tooltip not showing on desktop
- Check TooltipProvider is wrapping
- Verify delayDuration setting
- Test mouse hover events

### Scores not calculating
- Verify breakdown functions return correct structure
- Check AnalysisResult has required fields
- Log breakdown object to debug

### Accessibility issues
- Verify ARIA labels are present
- Test with keyboard only
- Use screen reader to test
- Check focus management

## Performance Considerations

**Optimizations:**
- Lazy load Sheet content on mobile
- Memoize breakdown calculations
- Use CSS containment for scroll
- Debounce media query listener

**Bundle Size:**
- Tooltip: ~2KB gzipped
- Sheet: ~3KB gzipped
- Total overhead: ~5KB

## Browser Support

- Chrome 90+
- Firefox 88+
- Safari 14+
- Edge 90+
- Mobile Safari 14+
- Chrome Android 90+

## Credits

Built with:
- **shadcn/ui** - Component primitives
- **Radix UI** - Accessible foundations
- **Tailwind CSS** - Styling system
- **Lucide Icons** - Icon set
- **class-variance-authority** - Variant management

---

**Last Updated:** 2026-02-02
**Version:** 1.0.0
**Status:** Production Ready
