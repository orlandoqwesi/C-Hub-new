# KalonCELLS Score Entry Tool Documentation

This document describes the architectural design and functional logic of the `app.teacherScoreEdit` page, focusing on data analysis, display mechanisms, and responsive layout.

## 📥 1. Data Ingestion & Analysis

The page is a decentralized, self-contained system that processes various academic data formats without external libraries (beyond `xlsx`).

### Analysis Engine
When a file is loaded (via the preceding list page), the system undergoes a specialized parsing phase:
- **CSV & Excel Parsing**: Uses a custom logic to isolate **Metadata** (Class, Year, Term) from **Tabular Data**. It automatically identifies student columns and score columns.
- **Dynamic Normalization**: If a file lacks explicit field labels, the engine injects professional standard columns: **Classwork (30)**, **Homework (30)**, **Midterm (40)**, and **Exams (100)**.
- **Subject Extraction**: The tool groups data by subjects, allowing multi-subject JSON files to be navigated within a single editing session.

## 🖥️ 2. Display Architecture

The page employs a dual-mode responsive architecture that switches layout based on the device's viewport.

### Desktop View (Table Layout)
- **High-Density Grid**: Standard spreadsheet-style entry with a `min-width` of 800px to prevent visual compression.
- **Sticky Column Mechanism**: The "Student Name" column is pinned using `sticky left-0`, ensuring teachers maintain context while scrolling through numerous test categories.
- **Interactive Layers**: Uses `z-index` management to allow global application menus to overlay the scoring content without interference.

### Mobile View (Card Layout)
- **Claymorphic Cards**: Each student is represented by a 3D-styled card with rounded corners (`[2.5rem]`) and depth shadows.
- **Localized Scrolling**: To prevent horizontal page overflow, student score inputs are contained in a `touch-pan-x` scrollable row within each card.
- **Focus Mode**: Priority is given to student identity, followed by tactile input fields.

## 🧭 3. Navigation & Intelligence

### Liquid Glass Subject Bar
- **Telegram-Style Navigation**: A horizontally scrollable bar displays all subjects.
- **Active State Animation**: Uses `framer-motion` for a "liquid" underline and glow effect that follows the user's selection.
- **Auto-Scroll Logic**: Automatically centers the selected subject tab using `scrollIntoView` whenever the selection changes.

### Smart Search Engine
- **Prioritized Indexing**: The search algorithm ranks names starting with the query higher than middle-matches.
- **Token Filtering**: Supports multi-word queries (e.g., "John D") to find students with matching first and last names.
- **Empty State Feedback**: Provides visual verification ("No Students Found") if the query returns zero matches.

## 🪄 4. Specialized Tooling

### Magic Wand (Auto-Distribute)
- Analyzes the `scoreSheetType` (Basic, Regular, etc.).
- Prompts the user for a total score and automatically partitions it across Continuous Assessment (SBA) categories based on preset percentage weightings (e.g., 30/30/40 for basic models).

## 📤 5. Regional Exporting
- **Self-Contained Export Centre**: Allows downloading the current state back to the original format or converting it to an "HOS-Ready" CSV.
- **Context Preservation**: Ensures metadata and subject indices are preserved during the conversion process.

---
*Created by Antigravity for Celagg C-hub.*
