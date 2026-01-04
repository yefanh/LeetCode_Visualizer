# LeetCode Visualizer (Python, Generic)

Paste your Python algorithm, provide inputs, and visualize execution steps by line.  
Algorithm types in the sidebar match common LeetCode/NeetCode categories.

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies: `npm install`
2. Run dev server: `npm run dev`
3. Open the shown local URL (usually `http://localhost:3000`)

## Quality (Local)

- Lint: `npm run lint`
- Typecheck: `npm run typecheck`
- Unit tests: `npm test`
- Production build: `npm run build`

## How to Use

1. Pick an algorithm type on the left.
2. Write/Paste Python in the editor. The app will run one of:
   - `solve(inputs)` if present  
   - the single public method on `class Solution`  
   - the single top-level function  

Example with `solve`:

```python
def solve(inputs):
    # inputs is a dict from the Inputs panel
    ...
```

3. Enter inputs in the **Inputs** panel. You can use:
   - Python-style literals:  
     ```text
     n = 5
     nums = [1,2,3]
     ```
   - or raw JSON: `{"n": 5, "nums": [1,2,3]}`
4. Click **Run**. The app runs Python in-browser via Pyodide and records each executed line as a step.

Notes:
- If `Solution` has multiple methods, add `solve(inputs)` to choose which one to call.
- Steps are captured automatically per line; highlights are not inferred yet.

## Data Model (MVP)

This app is **local-first**:

- Your per-type **Problems notebook** (add/rename/delete + code edits) is saved to browser `localStorage`.
   - This works offline and does not require an account.
   - Each user gets their own notebook in their own browser.

Optional Supabase features (only if you configure env vars + sign in):

- **Sharing**: create a public share link for a run snapshot.
- **Cloud notebook backup/restore**: back up your Problems notebook to Supabase and restore it later (Restore merges by latest `updatedAt`).
