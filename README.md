# Vuga AAC

**[Walkthrough video](https://drive.google.com/file/d/11ALnAjvop92pTYnx-89AKJn1B6W2rRHp/view?usp=drive_link)** · **[Technical report (PDF)](docs/report/Vuga_Final_Technical_Report.pdf)** · [Testing report](docs/testing_report.md)

**An offline Kinyarwanda picture-to-speech communication app for disabled children who cannot speak or are hard to understand, with on-device next-word suggestions that can learn each child's own words.**

| | |
|---|---|
| **Walkthrough video** | [Final product walkthrough (Google Drive)](https://drive.google.com/file/d/11ALnAjvop92pTYnx-89AKJn1B6W2rRHp/view?usp=drive_link) |
| **Technical report (PDF, 5 pages)** | [docs/report/Vuga_Final_Technical_Report.pdf](docs/report/Vuga_Final_Technical_Report.pdf) |
| **Testing and performance evidence** | [docs/testing_report.md](docs/testing_report.md) |
| **Public app** | [Open Vuga](https://vuga-app.onrender.com) |
| **Public API** | [API health](https://vuga-api.onrender.com/health); Neon email authentication configured |
| **Public hosting setup** | [Render + Neon deployment guide](docs/hosting.md), branch `deploy/vuga-cloud` |
| **Email account setup** | [Neon email accounts](docs/neon-auth.md); [hosted authentication release](docs/releases/neon-hosted-2026-11-17.md); [account management release](docs/releases/account-management-2026-11-21.md) |
| **Current release and validation** | [Consolidated release, 21 November 2026](docs/releases/consolidated-2026-11-21.md) |
| **GitHub repository** | https://github.com/jbyiringiro/capstone-project |
| **Project** | A Kinyarwanda-First Predictive Picture-to-Speech Communication System for Minimally Verbal Children with Disabilities in Rwandan Special Schools: Design and Preliminary Adult-Task Evaluation |
| **Evaluation** | Adults only (teachers, therapists, caregivers) in a preliminary usability and task study; no children take part. Approved by the ALU Research Ethics Committee on 2 November 2026 (approval code SEPT26-BSE-048) |
| **Author** | Josue Byiringiro, BSc Software Engineering (Machine Learning), African Leadership University |
| **Supervisor** | Junior Turatsinze |

## For moderators: run Vuga in about ten minutes

You need **Git** and **Node.js 20 or later** (which includes npm). Python is only needed for the optional API and the model pipeline (step 4 of the full instructions).

| | Windows 10/11 | macOS / Linux |
|---|---|---|
| Install Node.js | [nodejs.org](https://nodejs.org) LTS installer, or `winget install OpenJS.NodeJS.LTS` | [nodejs.org](https://nodejs.org), `brew install node` or your package manager |
| Install Git | [git-scm.com](https://git-scm.com/download/win), or `winget install Git.Git` | `brew install git` / `apt install git` |
| Terminal | PowerShell. Type `npm.cmd` instead of `npm` if PowerShell blocks scripts | any shell |

```sh
git clone https://github.com/jbyiringiro/capstone-project.git
cd capstone-project/app          # every npm command runs in app/, not in the repository root
npm ci                           # installs exact dependency versions from package-lock.json
npm test                         # 356 unit tests, about 10 s
npm run build                    # production build with the offline service worker
npm run preview                  # open http://127.0.0.1:4175
```

**What to try (about five minutes)**
1. **The child's board.** On the first page (*Ingenzi*), tap *njye* (I), *gushaka* (want) and *amazi* (water), then press **Vuga**. Vuga says the sentence "Ndashaka amazi." The three pictures in the *Birashoboka* row are the model's next-picture suggestions.
2. **The adult area.** Press and hold **Umurezi** for about a second, or focus it and press Enter. Choose **Komeza nta konti**, set a 4–6 digit PIN, and note the recovery code.
3. **Communication stages and progress** (added after the defence). Open **Iterambere** and choose stage 1, 2, 3 or 4. Then return to the board: stage 1 shows up to four large pictures, stage 2 six per page, stage 3 twelve with suggestions, stage 4 the whole screen. Messages are never limited in length. After a few messages, **Iterambere** shows the child's own record: pictures per message, longest message, different words and new words, week by week.
4. **Offline.** In Chrome or Edge, open DevTools → Application → Service workers and wait until the worker is *activated*: about 10 s locally, or about 80 s on a slow connection. Then tick **Offline** in the Network tab and reload. The board, the suggestions and the speech all keep working.

The same version is online at **https://vuga-app.onrender.com**. The free hosting plan can take up to a minute to wake up after a quiet period.

**If something goes wrong**

| Symptom | Fix |
|---|---|
| `npm ERR! enoent ... package.json` | You are in the repository root; run `cd app` first. |
| PowerShell: "running scripts is disabled" | Use `npm.cmd` and `npx.cmd`, or `Set-ExecutionPolicy -Scope Process RemoteSigned`. |
| Port 4175 already in use | Stop the other preview, or run `npx vite preview --port 4176`. |
| No sound | Unmute the device and tap once anywhere first; browsers block audio until the page is touched. **Erekana** shows the message without sound. |
| An old version keeps appearing | DevTools → Application → Storage → **Clear site data**, then reload. |
| Browser tests say Edge is missing | Install Microsoft Edge, or set `VUGA_BROWSER_CHANNEL=chrome`. |
| Python is blocked by Windows Application Control (school or work PCs) | Use another Python 3.11+ installation, such as Anaconda: `C:\ProgramData\anaconda3\python.exe -m uvicorn app.main:app --app-dir api --port 8000`. |

## Changes after the defence panel (December 2026)

The panel on 25 November 2026 asked five questions. This table shows what changed in the code for each one. The final report explains every change in its "Response to panel feedback" section.

| Panel comment | What changed | Where |
|---|---|---|
| "It was not clear what was trained or how the model was deployed." | A model card states what each of the four models is, its training data, size and accuracy, why the 100 KB Kneser–Ney trigram was deployed, and each step from training to the child's device. Refitting the trigram on the training split reproduces the deployed file byte for byte. | [docs/model_card.md](docs/model_card.md) |
| The live app did not work offline, so the deployed model was not on the device. | The browser installed the offline copy one file at a time, and the install was stopped before it finished. The worker now downloads several files at a time, and on a first visit the page helps too. With 0.6 s per file, the install now completes in about 80 s instead of being stopped after 5 minutes. | [app/src/service-worker/](app/src/service-worker/), `npm test` |
| "The machine learning part does not appear to be needed." | The model card and report separate what is learned (next-picture suggestions; the neural voice used to generate the Kinyarwanda clips) from what is rule-based (sentences). They report the measured benefit honestly: a simulated 14.4% fewer taps. | [docs/model_card.md](docs/model_card.md), sections 1–4 |
| "Not developmental … may limit students to three-word sentences." | **Communication stages** (one picture → two-picture combinations → short sentences → whole board) that the teacher chooses per child, each with guidance on modelling. A **progress record** follows the child's own pictures per message, longest message and new words week by week. No stage caps message length; a browser check composes a five-picture sentence at stage 2. | [app/src/development/](app/src/development/), caregiver tab **Iterambere**, `scripts/check-development.mjs` |
| "More real-world evaluation and testing are needed." | The progress record and the existing exports give teachers and researchers per-child data for longer field use. The report states what has and has not been evaluated with people. | Report, Chapters 4–5 |

## Project overview

Many disabled children cannot use speech to ask for help, make a choice, say "no" or join a conversation: children with autism, cerebral palsy, Down syndrome, intellectual disability or speech motor disorders such as childhood apraxia of speech. Rwanda's 2022 census counted 17,852 children aged 5 to 17 with a communication disability ([NISR](https://beta.statistics.gov.rw/file/14175/download?token=zQsSYuB4)). Augmentative and alternative communication (AAC) lets them communicate with pictures and a device that speaks ([ASHA](https://www.asha.org/Practice-Portal/Professional-Issues/Augmentative-and-Alternative-Communication/)), but most AAC apps are in English, are expensive, or need dedicated hardware or a constant connection.

**Vuga** ("speak") is a free Kinyarwanda AAC app that runs on an ordinary Android tablet or phone and works fully offline after the first visit.

**For the child**
- Tap picture cards to build a message; **Vuga** (or a tap on the message bar) speaks it in Kinyarwanda, **Erekana** shows it full screen, **Siba** removes the last word.
- **A dense picture board with Vuga's own pictures** (new): a white speech display bar showing the chosen words (and the sentence Vuga will say), a thin green toolbar, and a dense grid of keys that fills the screen of any phone, tablet or laptop (up to 12 × 7, never below 2 cm). Each key has its word on top and its picture below, coloured by word type. Section tabs above the grid open at *Ingenzi*, the everyday words. The pictures keep their order, and words a caregiver hides for a child leave no gap: the others close up, so every page but the last is full (changed on 4 November 2026; before, a hidden word left an empty key).
- **Each picture is said as soon as it is tapped** (new), so the child hears each word; Vuga then says the whole message.
- **Next words after a picture** (new, a caregiver turns it on): tapping *kunywa* (drink) adds the word and opens the drinks in the same grid (amazi, amata, umutobe, icyayi, igikoma, igikombe…); one more tap finishes the choice and returns the child to the page they came from.
- **Spoken as a sentence** (new): the pictures are joined into a Kinyarwanda sentence, so njye + gushaka + amazi is said "Ndashaka amazi." and njye + ntabwo + gukunda + amata "Sinkunda amata." Rule-based on the device: subject and verb become one inflected word, states (ndananiwe), requests (Mama, ngwino hano), "where" questions (Umusarani uri he?) and places (mu rugo), using 1,259 generated word clips. A verb is only inflected for a person the message names: a picture on its own, or a verb with no person, keeps its own word (gushaka, never ndashaka). Anything the rules do not cover is said word by word. A caregiver can switch it off per child.
- 188 everyday words, each with a licensed photograph (or an ARASAAC pictogram) and a Kinyarwanda voice clip.
- Three suggested next words in a separate row, from a Kneser-Ney trigram running in the browser, so the main board never moves.

**For the parent, teacher or therapist** (the **Umurezi** area, behind a long press and a PIN)
- One profile per child, with its own vocabulary and board settings. Under **Abana**, each child has **Hindura** (edit the name or code and age band; the child keeps their words, settings and messages) and **Siba** (delete, after a confirmation that names the child and says what goes: their words, settings, messages and game results on this device, and on the server too for a server child; custom words and recordings shared with other children stay). A deleted child cannot come back through the account copy from another device.
- **Amagambo mashya** (new in the final version): add a word from the child's life: take a photo, name it in Kinyarwanda, record it in a familiar voice. The word, its photo and its voice stay on the device: they are never sent to the server.
- **Board size** (new): fixed pages of 4, 6, 9, 12, 20, 24 or 40 pictures with page buttons, or **Byikora**, which fits as many large pictures as the screen holds (fewer on a phone, more on a tablet). Every picture keeps its place: a word hidden for a child leaves a blank key, so the pictures after it never move, and a page with nothing left to show is skipped. Four words can never be hidden, even with **Kuraho yose**: *oya*, *gufasha*, *kubabara* and *umusarani*, so a child can always refuse, ask for help, say it hurts and ask for the toilet. Child mode, which shows only the pictures a caregiver picks, is unchanged. On a tablet, a sideways swipe across the pictures also turns the page; a caregiver can switch swiping off for a child who turns pages by accident.
- **Aho umwana ari** (new): choose where the child is (home, school, a meal, play, the clinic, outside). That place's naming words then come first on the board, followed by the core words, actions, feelings and the body, which stay everywhere; naming words for other places leave the board. The toolbar names the place on every screen size. Each place's list can be edited per child.
- **Amagambo akurikira** (new): switch next-word pages on or off per child and choose which pictures follow which, for example remove *amata* after *kunywa*, or give a new picture its own next words.
- **Icyiciro umwana abona** (new, in Ikibaho): the section tabs are on by default, so the child picks a section, starting at Ingenzi. With the tabs switched off, the child sees every picture in pages, or the one section the caregiver chooses.
- **Amagambo afasha** (in Ikibaho): the three next-word suggestions (*Birashoboka*) are on by default on a new device, and a caregiver can turn them off.
- **Amagambo ku mashusho** (new, in Ikibaho): show each picture with its word, or pictures only (larger, and the message bar then shows pictures too).
- **Vuga buri shusho** (in Ikibaho): saying each picture on tap is on by default and can be turned off per child.
- **Personal suggestions** (new): suggestions re-ranked by this child's own frequency, recency and word pairs, computed on the device.
- **Iterambere: communication stages and progress** (new, December 2026, per child): the teacher or parent chooses one of four stages. *Ishusho imwe* is one picture at a time: child mode with up to four large pictures. *Amashusho abiri* is two-picture combinations: six large pictures per page, next-word pages and sentence speech, with no suggestions. *Interuro ngufi* is short sentences: twelve pictures and three suggestions. *Ikibaho cyose* is the whole board, with personal suggestions. Each stage says what the child does, how the adult models on the same board, and what the board shows. A stage never limits how long a message is, and the adult, not the app, decides when to move on. Below the stages, the child's own record for the last eight weeks shows messages, pictures per message, the longest message, the share with 2+ and 3+ pictures, and different and new words. It compares the child only with their earlier weeks, never with other children, and stays on the device. A gentle note suggests discussing the next stage when the recent record meets a simple, visible rule. It is a prompt, not an assessment.
- **Child mode** (new, per child): for young or early communicators the child sees only the pictures the caregiver chose (a ready-made board such as *Igihe cyo kurya*, or up to 12 picked pictures), with no categories or buttons to manage. Each tap says the word at once and shows it large, with a friendly character reacting. The caregiver can start **Shakisha**, a picture-finding game on the child's own board that awards stars, highlights the answer after two misses and shows progress to the caregiver. Game play is never counted as communication, and child-mode data stays on the device.
- **Gusuzuma amagambo** (new, in Amashusho): for the vocabulary review interviews, the 32 words on the paper review sheet shown one at a time in the sheet's order, with the picture, label and voice exactly as the board has them. Answers go on the paper sheet; the screen stores nothing.
- **Nibagiwe umubare w’ibanga**: setting the device PIN shows a recovery code to write down. Recover a forgotten PIN with that code offline, or by freshly signing in to the exact email account linked to this device. Every child's data stays. **Kwinjira** makes a new recovery code. The Neon deployment uses email recovery; the offline recovery code remains available.
- **Email caregiver accounts**: supply the adult's name, email and a password of 8–128 characters containing an uppercase letter, a digit and a symbol, then enter the verification code emailed by Neon. These password rules apply to signup and password reset; existing passwords remain usable for sign-in. Render hosts the app and API; Neon manages the database, passwords and sessions. Password reset also uses an emailed code. Sign-in first checks the email and account password, then opens a separate device-PIN screen. The 4–6 digit device PIN works offline, and **Komeza nta konti** sets up local access without a cloud account. Linking an account preserves the existing device PIN. In **Kwinjira**, **Hindura izina → Bika izina** changes the adult's name in Neon and Vuga; the email, account ID and children stay the same. **Siba konti yanjye → Siba konti burundu** asks for the account password, then permanently deletes the Vuga cloud data and the Neon login through Neon's management API. Deletion has been enabled on the live deployment since 21 November 2026, after tests on a disposable account. Only an HTTP 204 response from Neon confirms deletion; otherwise the app reports cleanup as pending and offers a retry. Local children, words, recordings and PIN remain after cloud deletion. [Setup, testing and migration](docs/neon-auth.md).
- **Legacy accounts**: the previous Firebase and phone implementations remain in source for controlled rollback. The Neon deployment hides phone signup and disables outbound SMS. Accounts are not merged solely because their email addresses match.
- **Ibibitswe kuri konti** (new, optional, in Ohereza): once the device is linked to the caregiver's account, each child known by a code (such as P-01) is saved to their account with their words and their board, place, next-word and child-mode settings each time they return to the board, and signing in on a new phone or tablet brings them back. As the proposal requires (NFR4: no child names or media on the server), a child the family calls by name, custom words with their photos, recorded voices, messages and the PIN stay on the device, and the server refuses them. Each save names the revision it builds on, so a device holding an older copy never replaces a newer one: a device that changed nothing takes the newer copy, and otherwise Ohereza lists what differs, child by child, and the caregiver keeps the account's copy or this device's.
- Large tiles, reduced motion, photos or pictograms, recorded familiar voices, a summary of completed messages, and export or sync only when the adult chooses.

**Optional server**: FastAPI provides verified adult accounts, child profiles, vocabulary, message sync, account backups, summaries and server-side prediction, with Swagger documentation. In Neon mode, the API forwards credentials over HTTPS without storing or logging them and checks the current Neon session on each protected request. The child's board continues to work offline.

**Software releases, 21 November 2026.** The [consolidated release record](docs/releases/consolidated-2026-11-21.md) identifies the deployed revisions and their validation. Earlier releases that day added [account name editing and deletion](docs/releases/account-management-2026-11-21.md), [verification-email delivery and password validation](docs/releases/signup-delivery-2026-11-21.md), and [separate account-password and device-PIN screens](docs/releases/account-pin-2026-11-21.md). Each record retains its own test counts and limitations; they should not be added together as independent tests of the newest build. Account deletion was checked using disposable accounts on an isolated Neon branch and in production, without changing existing accounts. The 20 November release keeps the caregiver header and section menu visible while scrolling ([deployment results](docs/evidence/dashboard-hosted-2026-11-20/checks.json)). This remains a capstone/test deployment on Render and Neon Free plans.

The earlier compatibility matrix contains seven complete configurations and two partial WebKit audio runs on one Windows laptop. Six adult teachers provided formative feedback at Autisme Rwanda on 18 November; that visit does not establish a child outcome or a controlled task-efficiency benefit. The linked technical report and walkthrough describe earlier milestones; their dated results should not be treated as a fresh test of this software release.

## Technical requirements

| Component | Requirement | Tested with |
|---|---|---|
| App runtime (child's device) | Android 9+ with Chrome or Edge 105+, Safari 16+ or Firefox 110+ (container queries, IndexedDB, service worker); about 20 MB free for the offline cache | Edge 155, Firefox 155, WebKit 26.6 (Safari engine), tablet and phone profiles |
| App build | Node.js 20+ and npm 10+ | Node 24.12, npm 11.6 |
| Front end | React 18.3, Vite 5.4, vite-plugin-pwa 0.20 (Workbox), Dexie 4.4 (IndexedDB) | as listed |
| App tests | Vitest 2.1, fake-indexeddb 6.2, Playwright 1.63 with Microsoft Edge installed (Firefox and WebKit optional) | as listed |
| API and ML | Python 3.11+ | CPython 3.11.15 |
| API | FastAPI 0.141, SQLAlchemy 2.1, Pydantic 2.13, Uvicorn 0.54, bcrypt, python-jose; SQLite for development, PostgreSQL 16 in Docker | as listed |
| ML (optional) | NumPy 2.4, Matplotlib 3.11 for the notebook; PyTorch 2.14, ONNX 1.23 and onnxruntime 1.30 for the GRU; transformers 4.57 for the transformer baseline | as listed |
| Development hardware | Any laptop that runs Node and Python; a GPU is only needed to retrain the neural baselines | Windows 11, Intel Core Ultra 7 255H, 31 GB RAM |

## Installation and running

**1. Get the code**

```sh
git clone https://github.com/jbyiringiro/capstone-project.git
cd capstone-project
```

**2. Run the app** (the child's board needs nothing else)

```sh
cd app
npm ci
npm test                 # unit, account and reference tests
npm run build            # production build with the offline service worker
npm run preview          # http://127.0.0.1:4175
```

For hot reload during development use `npm run dev` (http://localhost:5173). On Windows PowerShell, use `npm.cmd` if the execution policy blocks `npm`.

**3. Browser, compatibility and performance tests** (with `npm run preview` running in another terminal)

```sh
npm run test:browser     # browser regression checks in headless Microsoft Edge
npm run test:compat      # 9 browser/device configurations, writes docs/evidence/compatibility.json
npm run bench            # prediction latency in Node, writes nothing unless --out is given
```

`test:compat` starts its own servers and exits with an error if any configuration fails a check, logs a page error or is skipped. Firefox and WebKit runs need `npx playwright install firefox webkit`; a missing engine is reported as skipped. Headless WebKit on Windows has no audio output, so its two runs are reported as partial: everything else is checked, and Erekana is offered when speech cannot start.

**Test results, 1 December 2026** (Windows 11, Node 24.12, Microsoft Edge, Python 3.13 from Anaconda)

| Suite | Command | Result |
|---|---|---|
| App unit tests | `npm test` (in `app/`) | 356 passed in 38 files |
| Browser checks on the production build | `npm run test:browser` | 81 passed: Kinyarwanda and offline 25, adult access 17, final features 24, child mode 9, stages and progress 6 |
| API | `python -m pytest tests` (in `api/`) | 311 passed, 5 skipped (PostgreSQL only) |
| ML | `python -m pytest tests --ignore=tests/test_neural.py` (in `ml/`) | 38 passed; the GRU/ONNX tests need PyTorch (`ml[neural]`) |
| Offline install on a slow connection | HTTP/2 test server with 0.6 s per file (the live site's speed) | 1,868 files cached and the worker active in about 80 s; offline reload and speech passed |

**4. Python: notebook, ML tests and the optional API** (from the repository root)

```sh
python -m venv .venv
# Windows: .venv\Scripts\activate    macOS/Linux: source .venv/bin/activate
python -m pip install -e "./ml[dev,notebook]" -e "./api[dev]"

python -m pytest ml/tests api/tests          # ML and API tests
python ml/notebooks/run_notebook.py          # re-run the model notebook
python -m uvicorn app.main:app --app-dir api --host 127.0.0.1 --port 8000
```

Swagger UI is at http://127.0.0.1:8000/docs. Copy `.env.example` to `.env` in the API launch directory; from the repository root set `VUGA_MODEL_DIR=ml/artifacts`. Configure the app origin in `VUGA_CORS_ORIGINS` and keep a persistent `VUGA_JWT_SECRET` of at least 32 characters. For Neon accounts, follow [docs/neon-auth.md](docs/neon-auth.md), including the API Auth URL, trusted origin and `VITE_EMAIL_AUTH_PROVIDER=neon` in `app/.env.local`. No provider API key belongs in the browser. Keep `VUGA_SMS_LOG_ENABLED=false`. Back up existing databases before the additive schema migration. `docker compose up` runs the API with PostgreSQL 16. Install `ml[neural]` to run the GRU/ONNX tests and retrain the neural baselines.

**Study analysis.** `ml/scripts/analyse_study.py` runs the pre-specified tap-reduction analysis (RQ3). `ml/scripts/analyse_vocabulary_review.py` summarises the vocabulary review sheets (RQ1): `--template` writes a blank sheet CSV in the paper sheet's order (`vocab/review_words.csv`), and `--reviews` (plus optional `--mentions`) gives each word's counts and a proposed accept, revise, exclude or unresolved status by a fixed majority rule, with `--log-out` drafting rows for `vocab/decision_log.md`. The proposals are only drafts: the native speakers and the researcher decide. Keep participant files in `study/`, which git ignores.

**Using the app.** The board opens directly, with no account. Hold **Umurezi** (or press it with the keyboard) for the caregiver area. On first use, register and verify an adult email account. Sign in with the account password, then choose a separate 4–6 digit device PIN on the next screen and write down the recovery code. A device that already has a PIN asks for that PIN instead. *Komeza nta konti* sets up the offline PIN without a cloud account. Neon mode uses email accounts. Caregiver tabs: **Abana** (profiles), **Amashusho** (vocabulary, and the word-by-word review screen), **Amagambo mashya** (custom words), **Aho umwana ari** (words for where the child is), **Ikibaho** (the section the child sees, section tabs, suggestions, personal suggestions, sentence speech, speaking each picture, board size, motion, tile size, photos), **Amagambo akurikira** (next words after a picture), **Uburyo bw’umwana** (child mode, its pictures, the game and progress), **Ijwi** (speech and recordings), **Iterambere** (communication stage and the child's progress), **Incamake** (summary), **Ohereza** (export, sign-in, sync and the account backup), **Kwinjira** (the linked account, edit the account name, password reset, change device PIN, new recovery code, unlink or delete account).

## Repository structure

```
app/                         React PWA (the product the child and caregiver use)
  src/
    child/                   child mode: ChildBoard, ChildGame, FindGame (game rules), ready-made
                             boards, Mascot, word speaker
    board/                   full board: Board, SymbolCell, HoldButton, MessageDialogs,
                             MessageSession (ordered action log), grid pages, suggestions hook
    caregiver/               Dashboard shell and one component per tab, AudioSettings
    parent-access/           PIN gate (PBKDF2, cooldown, recovery code), email signup/code/reset
                             screens, legacy account screens and the idle/background lock hook
    prediction/              Predictor base class, KneserNeyTrigram, PersonalHistory,
                             PersonalReranker, bounded top-k, benchmark
    grammar/                 SentenceBuilder: pictures to a Kinyarwanda sentence, with the
                             generated word table (grammar_rw.json)
    speech/                  audio source chain (recording, installed clip, bundled clip, system
                             voice, generated sentence words), SpeechPlanner, player, warm-up
    storage/                 Dexie schema and one module per store: profiles, vocabulary,
                             messages, recordings, custom words, board preferences, device
                             backup
    server/                  API client, Neon email adapter, immutable account identities,
                             adult-requested sync, account backup and legacy adapters
    symbols/                 catalogue (CSV + custom words), categories, picture preparation
    shared/                  icons and artwork, Kinyarwanda error handling
  tests/                     Vitest suites mirroring src/, with Python parity fixtures
  scripts/                   Playwright suites, compatibility matrix, predictor benchmark
  public/                    photos, Kinyarwanda clips, pictograms, model artefact, icons
api/                         FastAPI service
  app/routers/               thin HTTP handlers: health, auth, symbols, profiles, sync, predict,
                             backup
  app/services/              business logic: accounts, Neon auth, legacy auth adapters,
                             catalogue, profiles, sync, account backup, summary, model registry,
                             domain errors
  app/                       main (composition root), dependencies, models (ERD), schemas, security
  tests/                     API, service and sequential batch tests
ml/                          vuga_ml package (data pipeline, morphology and sentence grammar,
                             n-gram, GRU and transformer models, re-ranker, metrics, study
                             analysis), scripts, notebook, tests
vocab/                       188-word Kinyarwanda vocabulary, lexicon, review-sheet word list,
                             decision log
docs/                        testing report, technical report, evidence JSON, screenshots,
                             deployment plan, hosting guide, physical-device test procedure,
                             project guide, results log
  archive/                   superseded plans and dated implementation records
design/                      Figma-importable mockups, tokens, icons
hardware/, device/           keyguard and talker firmware drafts (not built)
```

## Designs and screenshots

| Board with a 3×3 page (tablet) | Board on a phone |
|---|---|
| ![Board, 9-cell page](docs/screenshots/final-2026-10-22/board-grid-9-tablet.png) | ![Phone board](docs/screenshots/final-2026-10-22/board-grid-9-phone.png) |
| **Child mode: only the chosen pictures** | **Child mode: the Shakisha game** |
| ![Child mode](docs/screenshots/final-2026-10-22/child-board-spoken.png) | ![Picture-finding game](docs/screenshots/final-2026-10-22/child-game-hint.png) |
| **Caregiver: new words** | **Caregiver: board settings** |
| ![Custom words](docs/screenshots/final-2026-10-22/caregiver-custom-words.png) | ![Board settings](docs/screenshots/final-2026-10-22/caregiver-board-grid-settings.png) |
| **Caregiver: first setup with a mobile number** | **A new board: section tabs and suggestions** |
| ![First caregiver setup](docs/screenshots/final-2026-10-22/parent-first-setup.png) | ![Board on a laptop](docs/screenshots/final-2026-10-22/board-desktop.png) |
| **A new phone gets the account's copy back** | **Two devices disagree: the caregiver chooses** |
| ![New device restored](docs/screenshots/final-2026-10-22/parent-new-device-restored.png) | ![Account copy differences](docs/screenshots/final-2026-10-22/account-backup-choose.png) |

More: [all final screenshots](docs/screenshots/final-2026-10-22/), Figma mockups and design system in [design/](design/README.md).

## Machine learning

**[Model card: what was trained and how it reaches the device](docs/model_card.md).** In short, four predictors were trained on the same 2,621 Kinyarwanda messages mapped to pictures. The 102,634-byte Kneser–Ney trigram is exported to `app/public/models/kn_trigram.json` (SHA-256 `1d154f0a…`), bundled into the build, cached by the service worker on the first visit, and run in the browser with the child's vocabulary mask and optional personal re-ranking. No internet is needed to predict.

The [model notebook](ml/notebooks/vuga_model.ipynb) ([HTML](ml/notebooks/vuga_model.html)) covers data engineering, visualisations, architecture and metrics on Kinyarwanda sentences mapped to the board vocabulary (validation set):

| Model | Top-3 accuracy |
|---|---|
| Frequency baseline | 21.96% |
| Kneser-Ney trigram (shipped) | 45.78% |
| GRU | 46.92% |

All three are below the proposal's target of 60% top-3. The app ships the trigram: almost as accurate as the GRU, about 100 KB, and a suggestion takes 0.09 ms median in the browser. Its JavaScript port is tested against the Python model on every fixture prefix, as is the personal re-ranker. The earlier AfriBERTa transformer result, 48.0% top-3 on split v2, used an older lexicon and cannot be ranked directly against this table. A subsequent three-seed run on split v3, recorded on 18 November, reached **46.8% mean top-3 accuracy** (standard deviation 0.54 percentage points) at 338 MB. Each seed's paired bootstrap interval for its difference from KN included zero, so this validation does not establish a transformer improvement. The rerun improves comparability on the same validation split; the sealed test set remains unevaluated. See the [retained validation results](ml/notebooks/evidence/transformer_v3_validation.json) and [results log](docs/results_log.md). On the app's own board (section tabs, 20-key pages), the trigram's suggestions save a simulated 14.4% of taps on the validation messages, against the proposal's 30% simulation target.

## Deployment

The selected setup uses Render Free for the React PWA and Python API, plus Neon Free for PostgreSQL and Managed Better Auth. [render.yaml](render.yaml) defines the services; [docs/neon-auth.md](docs/neon-auth.md) covers configuration, test evidence, email limitations and the production switch. The [consolidated release record](docs/releases/consolidated-2026-11-21.md) records deployment revisions and checks. [Physical-device testing](docs/physical_device_testing.md) is a separate validation activity.

## Licences

| Material | Licence |
|---|---|
| Code | MIT |
| Online photographs | Per-image licence and attribution in the [photo manifest](app/public/photos/manifest.json) |
| Synthetic Kinyarwanda speech (Meta AI MMS-TTS) | CC BY-NC 4.0 (non-commercial) |
| ARASAAC pictograms | CC BY-NC-SA 4.0 |
| Training text (Digital Umuganda sentence corpus) | MPL-2.0, see the [notice](ml/notebooks/evidence/NOTICE.md) |

No held-out test examples, participant data, recordings or custom words are included in the repository.
