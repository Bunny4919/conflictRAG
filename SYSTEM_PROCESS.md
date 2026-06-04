# ConflictRAG: Platform Process & Data Flow Specifications

This document outlines the complete, end-to-end execution lifecycle, state transitions, visual components, and reinforcement learning logic of the **ConflictRAG** engine.

---

## 🗺️ System Data Flow Overview

```
User enters a question
        ↓
sendMessage() triggered
        ↓
State update (User message added) → UI reflects query instantly
        ↓
Input field cleared → Loading set to true → Animated status indicators render
        ↓
Lexical assembly of previous conversation logs (full JSON history preserved)
        ↓
POST request dispatch to Anthropic Messages endpoint
        ↓
ConflictRAG prompt execution: Simulated 5-source multi-dimensional query
        ↓
Contradiction discovery & Recency-weighted resolution
        ↓
RAGAS self-evaluation & Reinforcement Learning Source Selection reporting
        ↓
Structured JSON returned
        ↓
Parsing & Error boundary evaluation (Domain, Parse, and Network layers)
        ↓
State storage of parsed contents & raw backup payloads
        ↓
updateSessionStats() updates charts, sparks, grids, and monitors
        ↓
Section-by-section interactive layout rendering (11 Collapsible Panels)
        ↓
RLHF feedback logged → Training coefficients adjusted
```

---

## 🌀 Detailed Phase-by-Phase Specifications

### Phase 1: User Query Submission
- **Interface trigger**: The user inputs a query (e.g., *“What are the Masters requirements at TU Munich for Computer Science?”*).
- **Execution bounds**: The user clicks `Send` or presses `Enter`. The `handleKey` listener intercepts the key event, blocks raw newlines unless `Shift` is active, and hands execution off to `sendMessage`.
- **Double-submit protection**: The system enforces an immediate guard check:
  ```javascript
  if (!input.trim() || loading) return;
  ```

### Phase 2: Instant UI Transition
- **Visual Feedback**: The question is appended to the `messages` array, rendering the user message bubble on the right side of the chat window.
- **Input Reset**: The query is immediately cleared from the text area.
- **Progress Gauge**: `loading` is set to `true`, rendering a sleek pulsating dots widget stating: *“Agent retrieving sources & evaluating contradictions...”*
- **Scroll Alignment**: A side-effect listener triggers a smooth scrolling animation keeping the latest progress in focus:
  ```javascript
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, loading]);
  ```

### Phase 3: Conversational Memory Compilation
- To maintain deep contextual alignment, the system iterates over the active session history:
  ```javascript
  const history = messages.map(m => ({
    role: m.role,
    content: m.role === "assistant" ? (m.raw || "") : m.content
  }));
  ```
  This preserves structural JSON boundaries for previous assistant turns, preventing model drift and enabling subsequent follow-ups.

### Phase 4: API Dispatch
- The dispatch payload targets the Anthropic Messages endpoint:
  - **Model**: `claude-sonnet-4-20250514`
  - **Max Tokens**: `2048` (guarantees massive JSON payloads are not truncated mid-bracket)
  - **System Prompt**: `SYSTEM_PROMPT` containing specific schema targets, domain definitions, and constraint parameters.

### Phase 5: Response Parsing & Validation
- **Markdown Stripping**: Removes standard markdown fences (` ```json ` or ` ``` `) via a global regex:
  ```javascript
  const clean = raw.replace(/```json|```/g, "").trim();
  ```
- **Structure Boundary**: Validates content using three distinct error handlers:
  1. **Network Layer**: Caught via HTTP promise rejection, displaying a crimson card.
  2. **Format Layer**: Triggered if JSON fails validation, rendering an orange notice.
  3. **Domain Layer**: Checked via `domain_valid` key; renders a blue warning card with clickable redirection chips if queried topic is out of domain bounds.

### Phase 6: Session State Integration
- **Payload Commitment**: If parsing succeeds, the assistant message object is created:
  ```javascript
  { role: "assistant", content: parsed, raw: clean, timestamp: new Date().toISOString() }
  ```
- **Reset Markers**: `loading` is switched to `false`, releasing locks on inputs and buttons, and auto-scrolling to the new response card.

### Phase 7: Session Stats Calculation
- `updateSessionStats()` receives the parsed payload and updates the following session dimensions:
  - **Global Counters**: Increments total query count, total contradictions detected, and total refusals.
  - **Historical Arrays**: Appends confidence levels to `confidenceHistory` and RAGAS parameters to `ragsHistory`.
  - **Source Metrics**: Updates appearances and total trust weights. Logs RL rewards for the designated *most reliable source*.
  - **Severity Metrics**: Adjusts counts for LOW, MEDIUM, and HIGH contradictions to feed the distribution barchart.

### Phase 8: Structured Response Rendering
Renders the 11 key response blocks, managed dynamically via an index-based collapsed state dictionary (`collapsedSections`):

1. **Query Intelligence**: Lists extracted parameters (university, country, program, degree) alongside a bright cyan intent badge.
2. **Sources Queried**: Shows cards for all 5 sources with status checks, trust levels, and specific skip reasonings.
3. **Common Requirements**: Renders green-tinted checklists detailing verified criteria and certainty scores (confirmed, probable, unverified).
4. **Conflict Radar**: Renders an interactive SVG radar visualizer measuring concentric severity zones:
   - Concentric bands trace Low, Medium, and High contradictions.
   - Summarizes side-by-side comparative analysis of claims from Source A and Source B.
   - Highlights *Recency Winners* and highlights their real-world impact.
5. **Confidence Dashboard**: Features an SVG circular progress meter that dynamically calculates stroke dashoffsets:
   ```javascript
   const circumference = 2 * Math.PI * radius;
   const strokeDashoffset = circumference - (score / 100) * circumference;
   ```
   *Refuses the query* in favor of a warning panel if confidence drops below 40.
6. **RAGAS Evaluation**: Visualizes 4 metrics (Faithfulness, Relevancy, Precision, Recall) via multi-colored progress bars.
7. **Missing Information**: Renders descriptive panels for missing items with actions for manual checks.
8. **Recommendations**: Highlights actionable paths based on query intent, sorted by high-to-low priority.
9. **RL Agent Performance**: Showcases the reinforcement learning agent's selection metrics, including a reward signal bar and reward breakdowns.
10. **RLHF Feedback Bar**: Features dynamic *Helpful* / *Not Helpful* buttons. Once pressed, registers feedback, locks buttons, and adjusts the RL reward signal by `+0.1` or `-0.1`.
11. **Follow-Up Suggestions**: Offers clickable suggestions that instantly populate the chat input.

### Phase 9 & 10: Live Dashboard Updates
- **Source Trust Progress**: Reads live source states, animating status colors and trust weights.
- **Overview Analytics**: Recalculates average confidence levels, query distributions, and active convergence curves.
- **Recharts Line Chart**: Plots query progression vs confidence scores, bounded by safety reference markers at 60 and 80.
- **RAGAS Sparklines**: Renders four individual trendlines tracking semantic accuracy, grounding, and recall rates.
- **Conflict Distribution**: Renders a vertical 3D distribution chart of discovered high-to-low contradictions.
- **Policy Convergence**: Tracks simulated reinforcement learning convergence curves, which scale based on positive user feedback.

### Phase 11: Active Re-entry & Reset
- **Suggested chips**: Instantly trigger subsequent queries.
- **Collapse Hooks**: Let users toggle sections independently per message card.
- **Session Reset**: Clears active arrays and resets statistics while preserving the session ID.
