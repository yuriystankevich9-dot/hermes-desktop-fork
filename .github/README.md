# Hermes Desktop fork

Unofficial fork of [Hermes Desktop](https://github.com/NousResearch/hermes-agent): accounts rail with grey (exhausted) accounts and reset time, TeamPulse, one-group-per-provider model picker, preview beside the chat column, Ponytail toggle.

Kit: [`fork/`](../fork/). Install / port instructions (Russian, written for an AI agent): [`AGENTS.md`](../AGENTS.md). Current fork: **22** (`1.08.22`, base 1.0.8). Fork numbers continue across official versions.

New in 22: auto-height sidebar, Codex and Claude limits, rings for account groups and the active account, column and chat-switch fixes. Details (Russian): [`fork/HANDOFF-1.08.20.md`](../fork/HANDOFF-1.08.20.md), section 11.

**Windows x64:** restore 1.08.20 from the official 1.0.8 bundle (HANDOFF, section 2), then run `python -IB fork21/apply21.py <dir>` and `python -IB fork22/apply22.py <dir>`. **macOS:** `AGENTS.md`, section 4. Work on a copy, never on the official app.

Known limit: the server CPU/RAM graphs in the sidebar need a private plugin that is not published; without it they show dashes.

No credentials are needed or stored here: the fork reuses the existing Hermes home folder as is.
