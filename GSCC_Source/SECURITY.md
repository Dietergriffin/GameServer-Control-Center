# Security
Pre-release, single-admin, local-only tool. Do not expose port 8766 to the internet.
The elevated Windows task is a high-trust administrative process and launches
game binaries. Restrict write access to the installation and game directories.
Use a trusted Windows account, RDP or an authenticated tunnel; do not use
untrusted game packages or plugins. The session cookie is HTTP-only and same-site,
not Secure because loopback HTTP is used. Network access is intentionally rejected.
No arbitrary shell command or unrestricted file manager is exposed.
The application encrypts API credentials at rest using a local key; this does not
protect against someone with access to the same Windows account or data directory.
Palworld stores its own admin password in its game configuration. Never publish
data/, real game INIs, log files, keys, or backups. The diagnostic export deliberately
excludes raw logs, paths, hostnames, tokens and player data.
Report issues privately to the maintainer; never include secret values.
