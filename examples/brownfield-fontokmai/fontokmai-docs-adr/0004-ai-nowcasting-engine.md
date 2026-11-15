# 0004. AI Nowcasting Context Engine Architecture

Date: 2026-11-15  
Status: Accepted  
Supersedes: None  
Extends: [0002-on-device-radar-architecture.md](./0002-on-device-radar-architecture.md)

---

## 1. Context & Problem Statement
Following the rollout of on-device radar rendering (ADR-0002), user research indicated that while radar reflectivity heatmaps (dBZ) are technically informative, everyday commuters and motorbike riders need an immediate, plain-language decision: *"Will it rain at my exact spot within 20 minutes, and how severe?"*

However, introducing AI-driven weather summaries presents three critical architectural challenges:
1. **Cloud Cost & Latency:** Sending raw radar frames or coordinates to cloud LLMs would violate our zero-egress/privacy principle and add unacceptable network latency.
2. **Hallucination Risk:** Generative AI must never fabricate meteorological estimates.
3. **Repository Cleanliness:** Development artifacts generated during the AI development cycle must not pollute the permanent codebase.

---

## 2. Decision
We adopt the **Agentic Development Life Cycle (ADLC)** framework with a **Two-Tier Deterministic/Probabilistic Architecture**:

### 2.1 Deterministic First, Probabilistic Second
1. **Tier 1 (Deterministic SDLC Engine):** Pure Kotlin/Swift algorithms compute rain cell vectors, velocity, Euclidean/Haversine distance to user, and ETA. This calculation is 100% deterministic, mathematically verified with JUnit/XCTest, and runs on-device in $< 50\text{ ms}$.
2. **Tier 2 (Probabilistic ADLC Summarizer):** The output of Tier 1 is fed into a constrained Thai language template or on-device SLM. Strict guardrails ensure the summarizer can only describe the calculated numbers, eliminating hallucination.
3. **Instant Fallback:** If inference exceeds $800\text{ ms}$, the system immediately defaults to a pre-compiled localized string format.

### 2.2 Data Isolation
- A new table `nowcast_alerts` is created in SQLite, completely decoupled from the legacy `fonmayang.db` core tables.
- No personal GPS coordinates leave the user's mobile device.

### 2.3 Artifact Lifecycle
- Point-in-time AI artifacts (`adlc/plan.md`, `task.md`) are kept ephemeral and discarded post-merge.
- Verification steps are placed in GitLab MR descriptions, while architectural decisions are immortalized in this ADR.

---

## 3. Consequences

### Positive
- **Zero Cloud Cost:** On-device processing incurs $\$0.00$ in server egress and token costs.
- **Privacy Preserved:** Adheres to user privacy invariants.
- **Zero Hallucination:** Deterministic mathematical gating prevents false alarms.

### Negative
- **Local Storage Footprint:** Adds approximately $120\text{ KB}$ for the `nowcast_alerts` database cache.
- **Device Requirements:** Devices must support Android 10+ / iOS 16+ for efficient background processing.
