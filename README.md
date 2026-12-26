# Classroom AI

**Open [Play Classroom.html](Play%20Classroom.html) in a desktop or mobile browser with WebGL 2.** This file includes the game, fonts and classroom assets. It runs offline. You can also play on the local development server.

## Start a class

Use the topic menu or select **Browse** to search 43 lessons across math, science, computing and communication. Try **Comparing fractions** or a public speaking exercise. For another subject, choose **+ Custom topic**, type a topic and select **Suggest subtopics**. Pick a suggestion or write your own. Review the key idea, example, question and answer, then choose **Use this lesson**. The custom lesson stays in the topic menu until you reload. Its content appears on the board, in teaching moves and in Q&A.

Switch between 10 and 20 students to see the seating change. Drag the 3D model, use its curved arrows or hold Q and E to rotate it. Select **Start class** or press Enter.

The cursor starts free by default. Drag the scene or use Q and E to turn. Press F or select the mouse icon for mouse look. Press Esc to free the cursor again. In **Settings**, you can enable automatic mouse capture, change sensitivity or reduce motion.

## Talk to a student

- Click or tap a student or their desk from anywhere in the room. If they are behind another student, press **C** and choose their name. You can see each simulated activity, attention estimate and participation style in the roster.
- Choose **Stand up** or **Sit down**. Closing the conversation leaves the student in their chosen pose. Type a question and press Enter, or try a suggested question. Use Shift + Enter for a new line. Reopen a student's panel to continue the conversation. Each student has a separate history for the current class.
- Open **Teach → Explain in your own words** to share a typed explanation. Local attention rules respond to topic words, examples and reasoning cues. The last explanation also gives Groq context for student answers. These cues are a simulation and cannot determine actual comprehension.
- The class keeps moving during conversations. Choose **Pause** to take a break. The review includes the number of different students questioned and the number of replies.

## Optional Groq connection

The offline file works without a key. It uses scripted replies, subject packs for topics such as Python and photosynthesis, and editable prompts for other topics.

For generated subtopics and answers, use the local server at [Classroom AI](http://127.0.0.1:5173/). Start it with `npm run dev` if needed. Open **Settings → Connect Groq** and enter a fresh key from [Groq Console](https://console.groq.com/keys). Revoke keys shared in chat. The server verifies access to `openai/gpt-oss-20b` and holds the key in memory for this local server process. Manage or disconnect it from Settings. Tabs on the same local server share this connection.

Alternatively, configure `GROQ_API_KEY` in the server environment or a git-ignored `.env.local` before starting the server. A configured key loads again after a restart. Keep credentials out of client variables, source files and the offline build.

For generated lessons and student replies, the server sends the typed topic, relevant lesson content, latest typed explanation, selected student's name, role and activity, their last four exchanges and the new question as applicable. Starting the optional Groq voice coach also sends microphone clips for transcription and feedback. Saved videos stay in your browser. Review generated material before teaching. The local server is intended for private, single-machine use.

The [Studio prompt builder](http://127.0.0.1:5173/studio/#builder) uses the same local connection. Pick a project, create or open a saved prompt and run it with an agent. With Groq connected, the Studio can send prompts, project context, recent conversation and relevant tool results to Groq. In local mode, the chat shows a preview using agent instructions and local tools.

## First walk

You start at the front of the room. Walk down the middle aisle and approach Rahul to see him lower his phone. Turn around to find the board. The door on the side wall opens into a small hall. Use **Pause** to change class size or return to the starting view. Use the **Home** icon to leave a class and **Resume** to return to it while the same page stays open. Starting a new class or refreshing the page clears the previous session.

| Control | Action |
| --- | --- |
| W A S D or arrow keys | Walk forward, left, backward and right |
| On-screen arrows | Tap for a step or hold to keep moving |
| Mouse or touch | Move the captured mouse, drag when unlocked, or swipe on a touch screen |
| Q / E or curved arrows | Q turns left and E turns right, including while walking |
| I and K | Look up and down |
| Shift while moving | Move faster |
| F | Capture or release the mouse where supported |
| Space | Use the nearby interaction or return from board view |
| Click or tap a student | Ask them to stand, sit or answer a question |
| C or the focus counter | See the class roster and current activities |
| T or Teach | Choose a teaching move, see the board, answer students or review practice |
| M or the mic icon | Turn the microphone and live level graph on or off |
| V or Voice coach | Review the speech options or stop active coaching |
| L or Complete lesson | Mark a lesson complete and open the summary |
| X or Exam | Start or resume the exam, or see the results |
| R or Record | Start a recording during class, or stop and save the current one |
| H | Show the controls |
| Esc | Release a captured pointer, close a panel or pause |

## Microphone and recording

1. Select **Check mic**, allow microphone access and say a few sentences. The moving bars show recent input volume. Aim for green **Good level** while speaking. If you see **Too quiet**, move closer. For **Too loud**, move back. **No signal** during speech can mean a muted or disconnected microphone. The graph includes background noise and cannot judge clarity. The check ends when you close it and saves nothing.
2. Turn on **Record session** and choose **Start & record** to begin with the first classroom view. If mic access fails, retry or choose **Record without a microphone**. You can enable the mic later with M. You can also use M by itself to practise with the meter without recording.
3. Walk, teach and take student questions. The recording includes your view of the room, the board, lesson prompts, Q&A and enabled mic audio. It excludes your desktop, webcam and other tabs. The red timer continues in teaching panels. **Pause** and switching to another tab suspend capture and mute the microphone.
4. Select **Home** or **Finish and return home** to save and replay. **Complete lesson** opens the summary while the recording continues. Stopping with R, restarting the lesson or changing the class size also ends the recording. Resuming a lesson after returning home starts a separate clip if you enable recording again.
5. Open **Recordings** on the home screen to play, download or delete videos. Recordings stay in browser storage for the site or file you used. Download important clips before clearing storage or closing a private window. If browser storage is unavailable, download before closing the tab. Video format depends on browser support.

For microphone access, use a recent browser on the local development server or HTTPS. If your browser blocks microphone access to the offline file, use the local server.

## Voice coaching

In class, press **V** or select **Voice coach**. Review where audio goes before selecting **Start**. Ask everyone in earshot for permission. Checking the mic or recording a session does not start coaching.

- With Groq connected, the app sends short microphone clips with detected sound to Groq about every 10 seconds. Groq transcribes the clips and compares your recent words to the selected lesson. If the explanation seems unrelated, the coach suggests a way back to the topic. If only the feedback request fails, the app labels the local keyword fallback.
- Without a key, supported browsers can transcribe English speech. Your browser may send audio to its speech service. The classroom checks the transcript for lesson keywords on your device. This can miss analogies or flag a useful example. If recognition is unavailable, use **Teach → Explain in your own words**.

The coach pauses in menus and hidden tabs. Choose **Stop coach** or mute the mic with **M** to end it. Completing a lesson, opening the exam or leaving class also stops coaching. The latest tip and count of possible topic shifts appear in the summary. Tips can also appear in a session recording.

## Practice and feedback

Follow the four guided moves in **Teach** or give your own explanation. Select **Complete lesson** when you finish teaching. The summary shows guided steps, participation and average simulated focus. Select **Start exam** from the summary or **Exam** in class to answer three student questions. After each choice you see the preferred reply and an explanation. Only those three choices determine the exam percentage. You can resume, retry or return home. The topic library remembers completion and best exam scores for built-in lessons when browser storage is available. Custom topics and their results last until reload.

Students have individual activity cycles and react to proximity, questions and teaching choices. One student may leave through the door about a minute after class begins and return later. The practice timer pauses while modal menus are open. Class size changes reset the lesson.

The guided lessons use local rules. The activity counter summarizes simulated actions. The browser can remember your control settings. Multiplayer remains part of the [project plan](CLASSROOM-PLAN.md).

## Development

Tested with Node 22.13.1. The project uses TypeScript, Three.js and Vite. The standalone file is generated from source. Make changes in the source files and rebuild.

| Command | Purpose |
| --- | --- |
| `npm ci` | Restore the locked dependencies on a fresh checkout |
| `npm run dev` | Run the local server on loopback |
| `npm test` | Exercise movement, rotation, collision, reactions, lesson progress, scoring, mic levels and recording storage |
| `npm run build` | Check types, build the web assets in `dist/` and generate `Play Classroom.html` |

On Windows PowerShell, use `npm.cmd` if script execution is restricted. Open the standalone file or use the server. The source `index.html` uses development imports.

The floor plan and walking logic live in `src/world.ts`. Camera controls and the interactive home preview live in `src/controls.ts` and `src/preview.ts`. Room construction and procedural geometry live in `src/room.ts` and `src/geometry.ts`. Character animation lives in `src/students.ts`. See `src/practice.ts`, `src/lessons.ts` and `src/questions.ts` for behavior, lesson content and assessment. Input, rendering and the interface are wired in `src/main.ts`.
