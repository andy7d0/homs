# Variant Comparison: Secrets Management for HOMS

## Requirements (from user)

1. **Eliminate secrets from `oauth-settings.php`** (and git)
2. **Easily deploy secrets** to the deploy site
3. **KEEP them somewhere** — maybe encrypted?

---

## Side-by-Side Comparison

### Criteria Matrix

| Criterion | A: Env Vars | B: Encrypted File | C: Hybrid | D: Docker Secrets |
|---|---|---|---|---|
| **Secrets in git?** | ❌ No | ✅ Yes (encrypted) | ✅ Yes (encrypted backup) | ❌ No |
| **Encrypted at rest?** | ❌ Plaintext `.env` on server | ✅ `secrets.enc` in git | ✅ (backup path) | ❌ Plaintext JSON on host |
| **Auto-deploys with `build.sh -deploy`?** | ❌ No — manual `scp .env` or SSH edit | ✅ Yes — rides in `dist/` via rsync | ✅ Yes (encrypted part) | ❌ No — manual file placement |
| **Secrets on server after deploy** | Plaintext in `.env` | Plaintext in memory only (decrypted at runtime) | Plaintext in `.env` | Plaintext in JSON file |
| **Master key needed on server?** | ❌ No | ✅ Yes (1 key) | ✅ Yes (1 key) | ❌ No |
| **If server compromised → secrets exposed?** | ✅ Yes (read `.env`) | ✅ Yes (read master key + `secrets.enc`) | ✅ Yes | ✅ Yes (read JSON) |
| **Code complexity** | Low (~15 lines) | Moderate (crypto + CLI tool) | High (two mechanisms) | Low (~10 lines) |
| **New tooling needed?** | None | `secrets.sh` encrypt/decrypt script | `secrets.sh` + `.env` management | None |
| **Dev experience** | Copy `.env.example` → `.env.local`, fill in | Edit `secrets.json`, run `secrets.sh encrypt`, commit | Both | Create local JSON file |
| **Recovery if server lost** | Must have `.env` backup somewhere | Re-deploy from git + master key | Re-deploy from git + master key | Must have JSON backup somewhere |
| **Audit trail in git?** | ❌ No | ✅ Yes (encrypted diffs show changes) | ✅ Yes | ❌ No |
| **Risk of crypto bugs** | None | Moderate (must get encrypt/decrypt right) | Moderate | None |
| **Docker-native?** | ✅ `env_file` | ⚠️ Custom (file + env for key) | ⚠️ Custom | ✅ Volume mount |

---

## How Each Variant Meets Your Two Requirements

### Requirement 1: "Easily deploy secrets to deploy site"

```mermaid
graph TB
    subgraph "Variant A: Env Vars"
        A1[build.sh -deploy] -->|rsync dist/| A2[Server]
        A2 -->|❌ No secrets in dist/| A3[Manual: scp .env or SSH edit]
        A3 --> A4[docker compose up]
    end

    subgraph "Variant B: Encrypted File"
        B1[Edit secrets.json locally] --> B2[secrets.sh encrypt]
        B2 --> B3[Commit secrets.enc to git]
        B3 --> B4[build.sh -deploy]
        B4 -->|rsync dist/ with secrets.enc| B5[Server]
        B5 --> B6[docker compose up — HOMS_SECRETS_KEY from .env]
        B6 --> B7[PHP decrypts at startup]
    end

    subgraph "Variant D: Docker Secrets"
        D1[build.sh -deploy] -->|rsync dist/| D2[Server]
        D2 -->|❌ No secrets in dist/| D3[Manual: scp oauth-secrets.json]
        D3 --> D4[docker compose up — mounts /run/secrets]
    end
```

**Winner: Variant B** — secrets auto-deploy with the normal `build.sh -deploy` flow. No manual SSH step.

**Loser: Variants A & D** — require a separate manual step to place secrets on the server.

### Requirement 2: "KEEP them somewhere (maybe, encrypted?)"

| Variant | Where secrets live | Encrypted? |
|---|---|---|
| **A** | `.env` file on server | ❌ Plaintext |
| **B** | `secrets.enc` in git repo + decrypted in memory at runtime | ✅ AES-256-GCM encrypted |
| **C** | `.env` on server + `secrets.enc` in git | ✅ Partially (backup is encrypted) |
| **D** | JSON file on server host | ❌ Plaintext |

**Winner: Variant B** — secrets are encrypted in git (auditable, version-controlled) and only exist as plaintext in PHP memory at runtime. Nothing plaintext on disk.

**Loser: Variants A & D** — plaintext files on server disk.

---

## Detailed Walkthrough: Variant B (Encrypted File)

Since Variant B wins on both of your requirements, here's a deeper look:

### Architecture

```mermaid
graph LR
    subgraph "Developer Machine gitignored"
        SJ[secrets.json<br/>plaintext, gitignored]
    end
    subgraph "Git Repository committed"
        SE[secrets.enc<br/>AES-256-GCM encrypted]
        ST[secrets.php<br/>loader, committed]
    end
    subgraph "Server"
        ENV[.env<br/>HOMS_SECRETS_KEY=xxx only]
        SE2[secrets.enc<br/>from rsync]
        PHP[PHP-Swoole<br/>decrypts at startup]
    end

    SJ -->|secrets.sh encrypt| SE
    SE -->|rsync via build.sh| SE2
    ENV --> PHP
    SE2 --> PHP
    PHP -->|define constants| APP[OAuth endpoints]
```

### The Master Key Problem

Variant B **still needs one secret on the server**: `HOMS_SECRETS_KEY`. But this is fundamentally different from the current problem:

| Aspect | Current (oauth-settings.php) | Variant B |
|---|---|---|
| Secrets in git | 6+ secrets in plaintext | 0 secrets in plaintext |
| Secrets on server | In PHP source files (in `dist/`) | 1 master key in `.env` |
| If git repo leaked | All secrets exposed | Only encrypted ciphertext — useless without master key |
| If server compromised | All secrets in source | Master key exposed → can decrypt (but git is safe) |
| Number of manual secret placements | 0 (but everything is in git!) | 1 (just the master key, once) |

**Key insight:** You can't avoid having *something* on the server. The question is whether that something is in git (current, bad) or only on the server (Variant B, good).

### Encryption Approach

Use **AES-256-GCM** (authenticated encryption — detects tampering):

```php
// Encrypt (developer machine, via secrets.sh):
$plaintext = file_get_contents('secrets.json');
$key = hex2bin(getenv('HOMS_SECRETS_KEY'));  // 32 bytes
$iv = random_bytes(16);
$ciphertext = openssl_encrypt($plaintext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
file_put_contents('secrets.enc', base64_encode($iv . $tag . $ciphertext));

// Decrypt (server, at PHP startup):
$raw = base64_decode(file_get_contents('secrets.enc'));
$iv = substr($raw, 0, 16);
$tag = substr($raw, 16, 16);
$ciphertext = substr($raw, 32);
$plaintext = openssl_decrypt($ciphertext, 'aes-256-gcm', $key, OPENSSL_RAW_DATA, $iv, $tag);
$secrets = json_decode($plaintext, true);
```

This is **better** than the existing [`access.php`](../src/app/az4/access.php) `encode()`/`decode()` which uses AES-128-CFB (no authentication — vulnerable to bit-flipping attacks).

### `secrets.sh` CLI Tool

```bash
# Encrypt: secrets.json → secrets.enc (requires HOMS_SECRETS_KEY in local .env)
./dev/scripts/secrets.sh encrypt

# Decrypt: secrets.enc → secrets.json (requires HOMS_SECRETS_KEY)
./dev/scripts/secrets.sh decrypt

# Generate a new master key
./dev/scripts/secrets.sh genkey
# → outputs: HOMS_SECRETS_KEY=<64 hex chars>
```

### File Layout

```
src/app/ext/
├── oauth-settings.php      # Refactored: loads from decrypted secrets, no hardcoded values
├── secrets.enc             # NEW: encrypted secrets blob (committed to git)
├── secrets.php             # NEW: decrypt-and-define loader (committed to git)
└── .gitignore              # Ignores secrets.json (plaintext, never committed)

.env.example                # NEW: documents HOMS_SECRETS_KEY (committed)
.env                        # On server only: contains HOMS_SECRETS_KEY (gitignored)
```

### Deployment Flow (Step by Step)

```mermaid
sequenceDiagram
    participant Dev as Developer
    participant Git as Git Repo
    participant Server as Server

    Note over Dev: One-time setup
    Dev->>Dev: ./secrets.sh genkey → HOMS_SECRETS_KEY=xxx
    Dev->>Server: ssh + echo HOMS_SECRETS_KEY=xxx > /var/www/homs/.env

    Note over Dev: Each secret update
    Dev->>Dev: Edit secrets.json (gitignored)
    Dev->>Dev: ./secrets.sh encrypt → secrets.enc
    Dev->>Git: git add secrets.enc && git commit
    Dev->>Server: ./dev/scripts/build.sh -deploy
    Server->>Server: rsync dist/ (includes secrets.enc)
    Server->>Server: install.sh → docker compose up
    Server->>Server: ext_app reads HOMS_SECRETS_KEY from .env
    Server->>Server: PHP decrypts secrets.enc → defines constants
```

---

## Variant B vs Variant A: The Honest Tradeoff

| Question | Variant A answer | Variant B answer |
|---|---|---|
| Is it simpler? | ✅ Yes, much | ❌ No, crypto tooling needed |
| Does it auto-deploy? | ❌ No, manual `.env` step | ✅ Yes, rides with rsync |
| Are secrets encrypted? | ❌ No, plaintext on server | ✅ Yes, encrypted in git |
| Is it over-engineered? | No, it's standard | Maybe, for a small project |
| If I lose the master key? | N/A | ❌ All secrets unrecoverable from git |
| If server disk is read by attacker? | Secrets in `.env` exposed | Master key in `.env` exposed → can decrypt `secrets.enc` from git |

**The brutal truth:** Against a server compromise, **no variant helps** — the attacker gets the `.env` either way. The difference is purely about:
1. **Git safety** — Variant B keeps git safe even if repo is public/leaked
2. **Deploy convenience** — Variant B auto-deploys with existing rsync flow
3. **Complexity cost** — Variant B adds crypto tooling

---

## Final Recommendation

If your priorities are:
- **"Easily deploy"** + **"encrypted"** → **Variant B** (wins both your stated requirements)
- **"Simplest possible"** + "don't care about encrypted" → **Variant A**
- **"Standard Docker pattern"** + "don't care about encrypted" → **Variant D**

Based on your original message emphasizing both "easily deploy" and "encrypted", **Variant B** is the best fit.
