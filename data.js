window.PEER_DATA = {
  "weeks": [
    { "week": 6, "name": "Get set up and plan", "due": "End of Day 5" },
    { "week": 7, "name": "Prototype", "due": "End of Day 10" },
    { "week": 8, "name": "Polish and ship", "due": "End of Day 14" }
  ],
  "roles": [
    { "id": "design", "name": "Art, level, and UI lead",
      "look": {
        "6": "A style rule, folder layout, and asset list, plus a sketch of the level.",
        "7": "The level blocked out in Unity and the first art or UI in the project.",
        "8": "Final art, UI, and a finished level that work in the build."
      } },
    { "id": "programming", "name": "Gameplay programmer",
      "look": {
        "6": "A list of the scripts the game needs, and a first test commit.",
        "7": "The core mechanic and win and lose logic working in the repo.",
        "8": "At least 3 clean, commented scripts and bug fixes that work in the build."
      } },
    { "id": "producer", "name": "Producer and integrator",
      "look": {
        "6": "The repository with a Unity .gitignore, TEAM.md, and a task board where every task has an owner.",
        "7": "A current task board, the merge test done, and a cut list started.",
        "8": "The exported build, a bug list, and a clean repository."
      } },
    { "id": "writing", "name": "Narrative and audio-text lead",
      "look": {
        "6": "The one-sentence premise and a list of the text the game needs.",
        "7": "The first text or dialogue wired into Unity.",
        "8": "Final in-game text, the CREDITS file, and a trailer script."
      } },
    { "id": "combined", "name": "Combined roles (small team or solo)",
      "look": {
        "6": "Everything the combined roles promised for setup and planning.",
        "7": "Everything the combined roles promised for the prototype.",
        "8": "Everything the combined roles promised for the final build."
      } }
  ],
  "criteria": [
    { "id": "deliverable", "label": "Role deliverable", "text": "Did what their role promised this week." },
    { "id": "quality", "label": "Quality of work", "text": "The work is good enough that the team can use it without fixing it." },
    { "id": "reliability", "label": "Reliability", "text": "Shows up, commits steadily, and finishes what they say they will." },
    { "id": "teamwork", "label": "Teamwork", "text": "Shares progress, answers questions, and helps others." }
  ],
  "scale": [
    { "v": 4, "label": "Exceeds", "text": "Clearly beyond what the team needed." },
    { "v": 3, "label": "Meets", "text": "Did what was needed." },
    { "v": 2, "label": "Partly", "text": "Some of it, with gaps." },
    { "v": 1, "label": "Not yet", "text": "Little or none." }
  ]
};
