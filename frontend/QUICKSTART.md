# Quick Start Guide

## Installation & Running

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Start development server:**
   ```bash
   npm run dev
   ```

3. **Open browser:**
   Navigate to `http://localhost:3000`

## What's Included

### Completed Features
- Responsive layout with header, navigation, and footer
- React Router setup with 6 routes
- Mobile-friendly hamburger menu
- Modern design with CSS variables
- Hero section on home page
- Features showcase
- TypeScript type definitions

### Available Routes
- `/` - Home page with hero and features
- `/cars` - Browse cars (placeholder)
- `/about` - About page (placeholder)
- `/contact` - Contact page (placeholder)
- `/login` - Login page (placeholder)
- `/register` - Register page (placeholder)

### Component Structure
```
Layout (wraps all pages)
├── Header (navigation bar)
├── Main Content (page-specific)
└── Footer (site footer)
```

### Key Features
- **Sticky header** that stays at top while scrolling
- **Responsive navigation** with hamburger menu on mobile (<768px)
- **Active link highlighting** based on current route
- **Smooth animations** on page transitions
- **Mobile-first design** approach

## Next Steps

1. **Install dependencies** to enable development
2. **Customize colors** in `/src/index.css` CSS variables
3. **Add real content** to placeholder pages
4. **Build car listing** page with filters
5. **Create authentication** forms (login/register)
6. **Integrate backend API** using service layer

## File Overview

### Critical Files
- `/src/App.tsx` - Main app with routing configuration
- `/src/components/Layout.tsx` - Page layout wrapper
- `/src/components/Header.tsx` - Navigation bar
- `/src/index.css` - Global styles and design tokens
- `/vite.config.ts` - Vite configuration with API proxy

### Configuration
- Backend API proxy: `/api/*` → `http://localhost:8000`
- TypeScript strict mode enabled
- Path alias: `@/*` → `src/*`

## Customization

### Change Colors
Edit CSS variables in `/src/index.css`:
```css
:root {
  --primary-color: #2563eb;
  --primary-hover: #1d4ed8;
  /* ... more colors */
}
```

### Add New Pages
1. Create component in `/src/pages/`
2. Add route in `/src/App.tsx`
3. Add link in `/src/components/Header.tsx`

### Add Components
Create in `/src/components/` with:
- `ComponentName.tsx` (React component)
- `ComponentName.css` (styles)
