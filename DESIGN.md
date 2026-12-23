---
version: "DESIGN.md 1.0"
name: Quantro Corporate Light Design System
basedOn:
  - "VoltAgent/awesome-design-md — design-md/anthropic/DESIGN.md"
  - "VoltAgent/awesome-design-md — design-md/vercel/DESIGN.md"
  - "VoltAgent/awesome-design-md — design-md/ramp/DESIGN.md"
description: >
  An institutional, light-first corporate design system for Quantro — built on warm gallery ivory
  (#FAF9F5) and crisp pure-white (#FFFFFF) elevated surfaces, razor-sharp warm stone hairlines (#E4E2D9),
  authoritative charcoal ink (#141413), editorial sans + serif headline contrast (Plus Jakarta Sans +
  Instrument Serif), a restrained deep forest green status accent (#0F6E52), and a grounded near-black
  institutional footer band (#141413). Zero neon, zero dark spotlights, zero rotating beams, zero blue/purple AI slop.

colors:
  canvas: "#faf9f5"
  surface: "#ffffff"
  surface-soft: "#f4f2ec"
  surface-strong: "#e8e5dc"
  surface-dark: "#141413"
  primary: "#141413"
  primary-hover: "#2c2c2a"
  on-primary: "#faf9f5"
  ink: "#141413"
  ink-body: "#4a4945"
  ink-muted: "#75736d"
  hairline: "#e4e2d9"
  hairline-strong: "#cbc8bc"
  signal: "#0f6e52"
  signal-soft: "#e9f4ef"
  signal-border: "#b8decb"
  warning: "#b45309"
  warning-soft: "#fef3c7"
  danger: "#b91c1c"
  danger-soft: "#fee2e2"

typography:
  display:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 5.2vw, 4.25rem)"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.035em"
  display-editorial:
    fontFamily: "Instrument Serif, Georgia, serif"
    fontStyle: italic
    fontWeight: 400
  heading-lg:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "clamp(1.65rem, 3vw, 2.35rem)"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.028em"
  body:
    fontFamily: "Plus Jakarta Sans, system-ui, sans-serif"
    fontSize: "16px"
    fontWeight: 400
    lineHeight: 1.62
  label-mono:
    fontFamily: "JetBrains Mono, ui-monospace, monospace"
    fontSize: "12px"
    fontWeight: 500
    letterSpacing: "0.06em"
    textTransform: uppercase

elevation:
  card: "0 1px 2px rgba(20, 20, 19, 0.04), 0 6px 18px -12px rgba(20, 20, 19, 0.08)"
  card-hover: "0 2px 6px rgba(20, 20, 19, 0.06), 0 14px 32px -16px rgba(20, 20, 19, 0.14)"
  modal: "0 24px 64px -16px rgba(20, 20, 19, 0.22)"

radii:
  sm: "6px"
  md: "10px"
  lg: "14px"
  xl: "18px"
  pill: "999px"

guardrails:
  dos:
    - "Use warm gallery ivory (#FAF9F5) as the page canvas and pure white (#FFFFFF) for elevated cards."
    - "Use crisp 1px warm stone hairlines (#E4E2D9) to define architectural hierarchy."
    - "Use solid charcoal ink (#141413) for primary buttons and quiet editorial authority."
    - "Use deep forest emerald (#0F6E52) strictly for live status indicators, open badges, and active focus rings."
    - "Anchor the bottom of the site with a grounded Anthropic-style dark charcoal footer (#141413)."
  donts:
    - "NEVER use dark-mode neon glows, mouse spotlights, rotating conic border-beams, or pulsing laser dots."
    - "NEVER use blue or purple gradients or generic AI-slop hero decorations."
    - "NEVER use heavy drop shadows or frosted-neon glassmorphism."
---

# Quantro Corporate Light Design System

Built directly from real-world institutional design tokens extracted via `VoltAgent/awesome-design-md` (**Anthropic**, **Vercel**, and **Ramp**). Every surface prioritizes readability, editorial calm, architectural structure, and institutional trust.
