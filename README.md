# DSH sloppy runner

A vibe-coded DSH bundle that makes the Apptainer binary work in normal shell
commands under the DSH local sandbox, on Linux. It uses `bwrap` as the sandbox
runner and adds the device nodes Apptainer needs while preserving DSH's file
policy. It also activates the workspace's Nix dev shell automatically when a
`flake.nix` is present.

## Requirements

- DSH with `sandbox-local` `runnerCommand` support.
- `bwrap` (bubblewrap) and Apptainer installed.
- Linux with unprivileged user namespaces enabled for Apptainer.
- Access to the device nodes Apptainer needs: usually `/dev/fuse`, and
  `/dev/loop-control` plus `/dev/loopN` when Apptainer uses loop images. Loop
  nodes are typically group-restricted (for example `root:disk`).
- GPU support is optional; if present, the runner exposes the NVIDIA/WSL device
  allowlist.
- Nix (with flakes) is required for automatic dev-shell activation. Without Nix,
  or when the working directory has no `flake.nix`, commands stay in the native
  shell.

## Install as a plugin

`bwrap` is discovered automatically. If it is not found, point DSH at it with:

```bash
export DSH_GPU_BWRAP=/absolute/path/to/bwrap
```

The runner keeps DSH's file policy. Its preflight diagnostics use the
`dsh-gpu-runner:` prefix expected by the bundle patch. By default it sets
`APPTAINER_TMPDIR=/tmp` and `APPTAINER_CACHEDIR=/tmp/apptainer-cache-<uid>`
unless those are already set in the environment.

For Nix dev shells, commands in a directory covered by a `flake.nix` run with
that devShell's environment (captured via `nix print-dev-env` and injected
into the command; no per-command `nix develop`). Set `NIX_CACHE_HOME` to a
per-workspace writable cache automatically through the bundle config.

## Verify

```bash
node --test test/runner.test.mjs
apptainer exec --no-home /path/to/image.sif /bin/echo apptainer-ok
nvidia-smi -L   # optional GPU check
echo "$IN_NIX_SHELL"   # impure inside a directory with flake.nix
```
