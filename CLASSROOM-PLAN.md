# Classroom AI

**Product and build plan** · Design draft 01 · Working title

**The promise**  
A teacher walks into a room, explains an idea, notices who is struggling, changes the explanation and tests whether it helped. A learner can also attend another person's class, choose a character and participate. The teacher leaves with one specific moment to practise again.

**First playable lesson**  
Five minutes, ten AI classmates, one concept and one chance to try again. Before adding more rooms, test whether a teacher can use a classroom cue to make a better explanation. The lesson in section 04 is a proposed test case.

**Reading guide** · Sections 01–03 cover the product and screens. Sections 04–06 follow a lesson and explain how feedback works. Sections 07–08 describe the components, build order and acceptance tests.

## 01 · What we are designing

| Agreed direction | Proposed starting point |
| --- | --- |
| A walkable, first-person 3D classroom in a browser | Desktop first, mouse and keyboard, plus click-to-move and a seated view |
| A teacher can choose the size of the audience | Offer 10 or 20 student seats. Start with 10 for the first test. The teacher occupies a separate place. |
| Each AI student has their own attention, personality and behavior | Start with one classroom and a repeatable five-minute lesson before opening up to any topic |
| Real learners can join, choose an avatar and choose how to behave | Invite-only rooms first, then a moderated public directory |
| Different modes for practice, learning and deliberate disruption | Keep participation rules separate from who can enter |
| Questions after the explanation, percentage scores and coaching | Start with student Q&A. Try an optional learning check and mentor discussion later. |

**Still open** · Final name, first audience and language, whether all three assessments belong in a normal session, and whether to support webcams. A webcam is unnecessary for the first release. The example lesson and numbers below are illustrative.

## 02 · How people move through the product

**Teacher** → Home → Create a class → Check microphone and controls → Enter at the door → Teach → Take questions → Review → Retry a moment.

**Learner** → Browse classes or use an invite → Read the room rules → Choose an avatar → Enter and sit → Listen, react or ask → Give optional feedback → Leave.

**Observer** → Join a room that allows observation → Watch from a fixed or seated view → Leave. This proposed role has no microphone, seat in the class count or effect on scoring. The room shows its observer count.

### Screen layout

| Screen | What the person sees | Most important action |
| --- | --- | --- |
| Home | Teach, join by code, discover live classes and resume a previous exercise | Choose a role for this session |
| Create | Lesson title, audience level, one learning goal, language, time, capacity, mode and access. A preview shows who can join. | Create room |
| Discover | Topic, host, language, level, rules, seat availability and human/AI mix. Private classes stay hidden. | Preview a room |
| Ready room | Avatar and display name, microphone test, captions, controls, class rules, consent and host admission | Enter, listen only or go back |
| Classroom | Full-screen 3D room. Small clock and mic indicator above, contextual controls below, raised hands at the edge. Hide nonessential controls while speaking. | Teach, listen or interact |
| Questions | Stay in the room. One speaker at a time, question text, queue, answer, defer and finish. | Answer in your own words |
| Review | One coaching priority, a score with its evidence, timeline, AI outcomes and separate human feedback | Inspect a moment |
| Practice history | Attempts grouped by lesson, goal, difficulty and rubric version | Repeat the same exercise and compare |

If a class is full, offer a waitlist or authorized observation. If the mic fails, offer typed practice or listen-only entry. If someone disconnects, reserve their seat briefly and restore their role and state on return.

### Room rules

| Mode | Participants | Behavior |
| --- | --- | --- |
| Practice | Teacher and AI | Pause, repeat and adjust difficulty. No public entry. |
| Learning | Real students, optional AI | Hand queue, reactions, teacher grants the floor |
| Challenge | AI and consenting participants | Agreed distractions, side conversations and interruptions. The teacher can end the exercise immediately. |
| Open discussion | Real students, optional AI | Participants can request or take a turn under host rules. The host can return to a queue. |

**Access** is a separate setting. Solo practice is private. A shared room can be invite-only or publicly listed. Public discovery comes after moderation is ready. A private class with friends can use any shared mode.

## 03 · What happens inside the room

The teacher enters through the door. The clear path runs past the front board, between desks and around the back row. They can teach from any position, face the class, turn to write, present a slide or approach a student while speaking. Movement never cuts the microphone. Moving closer can change behavior, but proximity alone earns no points.

| Role | Controls and cues |
| --- | --- |
| Teacher | Walk with WASD or select a destination, look with the mouse, interact with a desk or board, mute, call on a raised hand and open the roster. Escape releases the pointer. All key bindings are proposals. |
| Real student | Select a character and available seat. Listen, take notes, signal confusion, raise or lower a hand, ask by voice or text, applaud, or leave. “Not listening” changes the avatar's pose. It does not mute audio or submit negative feedback. |
| AI student | Look at the board, make notes, hesitate, ask, whisper, check a phone, put it away, leave through the door or return. Individual traits make the response vary. |
| Host | Admit, grant speaking rights, silence side conversations, mute, remove, lock, report or end the session. A muted person retains a text channel for permitted questions. |

**Attention in the room** · Realistic mode shows body language and questions. Optional coaching mode adds a compact seat map of observable events such as a hand waiting or a student leaving. An after-class trace can explain simulated states. Never present a real person's thoughts, gaze or comprehension as known.

**Seat map** · Match the desk layout and mark the board end. Select a seat to locate the student in the scene and see their current action, last change and any unanswered question. Distinguish a human seat, an AI seat, a temporary reservation and a vacancy with text or symbols as well as color. Closing the map returns the teacher to the same position.

**Seats** · A 20-seat room could hold 5 people and 15 AI classmates. A new person gets a vacant seat first. If AI replacement is enabled and no seats are free, retire one idle AI at a transition and then admit the person. Never replace a human, an active speaker or a reserved reconnecting seat. Keep the new participant's history separate. A real learner leaving is recorded as a departure with no assumed reason.

## 04 · One lesson to test the idea

**Goal** · Explain why one third is larger than one quarter when both refer to the same whole. The times below describe an example session.

| Moment | Visible event | Teaching opportunity |
| --- | --- | --- |
| 00:00 | Enter, walk to the board and greet ten AI students | Ask which fraction seems bigger and why |
| 00:50 | Rahul checks his phone. Meera looks at the board but hesitates. | Decide whether to move, ask a question or change the explanation |
| 01:10 | Walk alongside Rahul. He puts the phone away. | His visible attention changed. His understanding is still untested. |
| 01:35 | Meera raises a hand and asks why four does not mean a larger piece | Invite a prediction and acknowledge the misconception |
| 02:10 | Draw two equal strips and divide them into thirds and quarters | Connect the number of equal pieces to the size of one piece |
| 03:10 | A student asks whether the rule still works for different-sized pizzas | Explain why the size of the whole matters |
| 04:00 | Ask which is larger, one fifth or one sixth of the same bar, and ask why | Check whether learners can transfer the idea |
| 05:00 | Review the missed cue and repeat from 01:35 | Try a different explanation with the same starting conditions |

**Challenge variation** · In a 20-seat class, an AI student at the back leaves at 02:10. The teacher can continue, pause to check on the room or follow up at the next activity. Show an empty desk and a timestamp. A departure alone changes neither the teaching rubric nor the score. This scripted variation makes the interface easy to test. The finished simulation should vary the event and its timing with the scenario.

The first test succeeds if the speaker can **notice a cue, make a teaching choice and see a credible consequence**. A scripted demonstration can test movement. To validate the product, the simulation must distinguish a useful explanation from an unrelated one without depending on a button press.

## 05 · How an AI student works

Each seat has an independent state. A shared lesson analysis keeps the class grounded in the same conversation. Students can still hear different details and reach different conclusions.

| Layer | What it holds or does |
| --- | --- |
| Stable characteristics | Prior knowledge by concept, willingness to speak, interests, distractibility and patience. Distribute traits independently of appearance. |
| Perception | Relevant speech, board changes, nearby peers, line of sight, distance, recent questions and who has the floor |
| Changing state | Attention, uncertainty, interest, fatigue, social influence, current activity and time since last interaction |
| Memory | Concepts heard, examples, unresolved questions, misconceptions and what the learner already asked |
| Behavior | Choose a plausible next action, observe a minimum duration and allow time to recover. Animate transitions smoothly. |
| Conversation | Generate a question only when the student has a reason and an available turn. Constrain it to that student's memory and the lesson. |

**Example** · Meera is attentive and thinks a larger denominator makes a larger piece. Rahul missed the original definition. A confident student may ask immediately, a quieter one may wait for an invitation. If the teacher gives an unrelated joke, interest can rise without changing either misconception.

**Decision cycle** · A room service updates inexpensive individual rules a few times a second. On a meaningful speech or board change, analyze the new material once, then apply it to each student's current state. Use a language model for selected questions and answers. Coordinate speaking turns, limit repeated disruptions and cancel stale responses. Keep movement, gestures and turn-taking working if the model is slow.

**Guardrails for realism** · Pauses can mean thinking. Looking away can mean note-taking. A disruption can have a cause unrelated to teaching. Do not train speakers to pace the room continuously, police every glance or chase a perfect attention score.

## 06 · Feedback that the speaker can use

**Proposed sequence** · Start with one or two questions grounded in the lesson. Offer a short transfer question for students and an optional mentor conversation. Keep the last two selectable until we decide whether they should be standard.

### Example report

**75% on the teaching rubric** · This example uses four equally weighted criteria. For each, 0 means the skill was absent despite an opportunity, 2 means partial evidence and 4 means clear, consistent evidence. Use 1 and 3 for intermediate performance.

| Criterion | Example | Evidence the teacher can inspect |
| --- | --- | --- |
| Clarity | 3/4 | Explained equal parts but left the equal-whole condition implicit at first |
| Examples | 4/4 | Used two equal strips and connected the drawing to the explanation |
| Responding to learners | 3/4 | Addressed Meera's misconception after her hand had been up for a while |
| Checking understanding | 2/4 | Asked for the larger fraction but moved on before hearing the reasoning |

**Calculation** · 12 points earned out of 16 available gives 75%. Show missing evidence as “not observed” and exclude it from the denominator. With fewer than three observable criteria, show qualitative feedback only. A poor transcript should prompt review or retry. Do not score accent, personality or physical mobility.

**Keep three types of evidence separate**

1. **Teaching behavior** comes from time-linked statements, board use, questions and responses. Show the rubric version and allow the teacher to flag an inaccurate reading.
2. **AI outcomes** show simulated reactions and answers. Test learners using what they heard, withhold the answer key and grade separately. This is a diagnostic exercise, never proof that real students learned.
3. **Human feedback** comes from voluntary answers and ratings. Show the number of responses, skip missing answers and keep role-play gestures out of the calculation. Never combine AI and human results into one learning rate.

**Next attempt** · “At 01:35, ask Meera to predict which piece is bigger before drawing the strips. Then ask her to explain a new example.” Retry privately from the checkpoint with the same AI state. For a shared class, create a separate AI-only exercise without reproducing real participants or their voices.

## 07 · Components and responsibilities

These are proposed engineering choices. Keep the first version small enough to test with one facilitator and one browser.

| Component | Starting choice | Responsibility |
| --- | --- | --- |
| Browser interface | React, TypeScript and Vite | Setup, room controls, accessibility, discovery and reports |
| 3D scene | Three.js, React Three Fiber and Rapier | Camera, walkable paths, collisions, seating, gaze targets and board interaction |
| Assets | Blender, rigged glTF avatars and reusable animations | One modular classroom, shared animation clips, varied characters and simplified distant models |
| Room service | Node.js, TypeScript and WebSockets | Authoritative seats, roles, positions, timestamps, board changes, moderation and reconnects |
| Student simulation | Independent state machines in a shared room process | Perception, memory, timing, action selection and an ordered speaking queue |
| Voice and language | Streaming transcription, lesson analysis, selective dialogue and text-to-speech through server adapters | Convert speech into lesson events, surface uncertainty and give selected AI students a voice. Support typed input and captions. |
| Human audio | WebRTC with a managed media server such as LiveKit | Route live speech and microphone permissions. Keep voice traffic separate from movement messages. |
| Data and review | PostgreSQL, optional object storage and background workers | Session events, rubric evidence, checkpoints, consent, reports and deletion. Add a queue or cache when measured load requires it. |

**What happens when the teacher speaks**

1. The browser sends authorized audio for transcription. Captions update locally. In a shared room, other participants hear the teacher through the media service.
2. The room orders finalized transcript segments alongside movement, board changes and hand raises. A shared analyzer identifies concepts, examples and questions.
3. Each simulated student updates only from the information available to them. The server publishes changes in action and pose. The browser renders motion locally.
4. The turn manager selects one speaker. A delayed question that no longer fits is dropped. The room continues even when external services time out.
5. At the end, a worker links evaluation claims to event times, produces the report and saves only permitted history.

### Data to keep distinct

| Record | Key information |
| --- | --- |
| User and avatar | Display name, preferences, appearance and accessibility choices |
| Room and session | Host, mode, visibility, topic, goal, size, start and end, scenario seed and version |
| Participant and seat | Human or AI, role, permissions, join and leave times, seat reservation |
| Event and checkpoint | Session sequence, time, source, type, allowed payload, simulation state and version for retry |
| Assessment and feedback | Rubric version, criterion, evidence references, confidence, optional human response and retry link |

### Scale, privacy and reliability

- **Scale by room.** Give one process ownership of a room at a time. Partition rooms across workers and route returning participants to their room. Send compact movement updates and interpolate between them. Do not start a separate continuously speaking model per student.
- **Measure before expanding.** Test 10 and 20 seats, then concurrent rooms. Track frame rate on a named test device, event delay, speech latency, dropped turns, reconnect success, model usage and cost per completed practice minute. A 20-seat demo does not establish platform capacity.
- **Keep the room usable during failures.** Reduce visual detail on slower devices. Offer captions, text input, reduced motion, seated navigation and keyboard access. If analysis fails, mark evidence unavailable instead of inventing scores.
- **Limit access.** Enforce roles server-side, keep service credentials off clients, make AI identities visible, provide mute, block and reporting controls, and separate participant speech from model instructions.
- **Minimize collection.** Show microphone and transcription status before entry. Keep raw audio recording off by default. Explain what is processed, get permission before saving transcript excerpts and provide deletion. Start with adult testers in private rooms. Resolve age-appropriate safeguards and moderation before opening rooms to younger users.

## 08 · Build order and acceptance tests

| Stage | Deliverable | Ready to move on when |
| --- | --- | --- |
| 1 · Walk the room | One browser, one classroom, ten seated characters, door, board, desks, aisle and basic animations | A tester enters, reaches the back, turns and uses the board without clipping, losing controls or stopping speech capture |
| 2 · Teach a lesson | One goal, ten independent AI states, speech or text, hand raises, distraction and a student question | A useful explanation and an unrelated explanation create meaningfully different learner responses from the same initial state |
| 3 · Close the loop | Student Q&A, evidence-based report, checkpoint and private retry | A teacher can find one missed cue, try again and compare results. Missing evidence stays unscored. |
| 4 · Vary the class | Choose 10 or 20 seats, change difficulty and support additional topics | A second topic works without rewriting the simulation. Test 20 seats on the agreed devices. |
| 5 · Invite people | Avatar picker, voice, seat handoff, human actions, host controls and optional feedback | Two browsers agree on seats and actions. Disconnect, rejoin, mute, removal and concurrent claims work. Human gestures never change the teaching score. |
| 6 · Open discovery | Public listings, room rules, observer access, reporting, monitoring and room distribution | Capacity, moderation, consent, deletion, failure and cost tests pass against agreed launch thresholds |

**First usable milestone** · Stages 1–3. A teacher can enter a classroom, teach one concept to ten AI students, answer a question, get evidence and try again. Invite-only multiplayer is the next major release after class-size and topic testing.

**Private session replay** · The single-player classroom now includes a mic check, a live volume graph and optional session recording. Teachers can replay, download or delete lessons in their browser. See [Microphone and recording](README.md#microphone-and-recording) for controls and storage details. Shared classes would need a separate consent flow before recording other participants.

**Defer until the core exercise works** · Webcam tracking, VR, elaborate avatar inventories and a large public catalogue. Revisit each feature only if it helps someone teach, learn or practise more effectively.

**Proposed starting lesson** · Use the fractions example for the pilot. To substitute another topic, keep one clear misconception and one transfer question so we can still compare teaching approaches.
