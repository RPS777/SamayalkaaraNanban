# Nanban, the character

A small project on its own, for drawing Nanban and testing how he moves. The app in `frontend/` doesn't use it yet.

```bash
npm install
npm run dev
```

Then open http://localhost:5180.

| File | What it is |
|---|---|
| `src/nanban/NanbanDrawing.tsx` | The drawing, in separate pieces |
| `src/nanban/nanban.css` | How the pieces move in each mood |
| `src/nanban/Nanban.tsx` | The component: `<Nanban mood="hello" width={250} />` |
| `src/TestPage.tsx`, `src/test-page.css` | The page for trying him out. Not for the app |

The moods are the same seven as in `frontend/src/pet/sheet.ts`, so the app can take the `src/nanban` folder when he is ready.
