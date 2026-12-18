---
name: simpo-cli
description: "Operate SIMPO through the installed SimpoCLI safely and efficiently. Use for CLI configuration, identity or scopes, BioModel/DataSet/Project lifecycle, local generation of wastewater reactor layout alternatives and topology mutations, Project Variables, NSGA-II and ε-NSGA-II static optimization or rolling SetPoint control, starting or monitoring calculations and Controller PI trials, SIMC tuning estimates, paginated result retrieval, troubleshooting, or scripts that consume CLI JSON output."
---

# SimpoCLI

Treat the installed CLI as the source of truth. Use this Skill as task routing and
safety guidance, then read only the reference for the requested command group.

## Run SimpoCLI directly

1. Run the requested `simpo` command directly. Do not run `simpo --version`,
   `simpo --help`, command-specific `--help`, or `simpo me` as routine
   preflight checks.
2. Treat the CLI and backend response as authoritative for command availability,
   authentication, ownership, validation, and scopes. If a command returns a
   usage or unsupported-command error, then consult the relevant `--help` and
   explain whether SimpoCLI must be updated. Use `simpo me` when the user asks
   for identity/scopes or when diagnosing an authentication problem.
3. Never ask the user to paste a Token into chat or place one in a command,
   script, generated file, or log. Direct the user to `simpo configure` for
   interactive hidden input when configuration is needed.

## Route the task

- For CLI/Skills installation or updates, Token configuration, identity, scope, logout, output, or
  authentication problems, read [Token and CLI basics](references/token-and-cli.md).
- For any BioModel create/get/update/sync/release task, read
  [BioModel commands](references/biomodel.md).
- For DataSet or Project lifecycle and Variable operations, read
  [DataSet and Project commands](references/dataset-and-project.md).
- For alternative reactor sequences, anoxic zones or parallel branches, use
  [generate-design-mutations](references/dataset-and-project.md#reactor-layout-alternatives).
  This local command generates unscored candidates without a Token or a solver.
- For calculation preparation, engine selection, status polling, bounded result
  retrieval, or stopping,
  read [Calculation commands](references/calculation.md).
- For a BSM1 Project, read [reproducing a saved BSM1 case](references/calculation.md#reproduce-a-bsm1-project).
  For KLaPump, mixed inlet response, Controller or Assessment definitions, see
  [DataSet and Project commands](references/dataset-and-project.md#datasets).
  To read a saved WNSE, Assessment or controller trace, use
  [read a BSM1 comparison](references/calculation.md#read-a-bsm1-comparison).
- For PI tuning on a saved Project, use `trial-controller` and its trial-specific
  status and stop commands. See [Controller trials](references/calculation.md#controller-trials).
- For interpreting saved results, Mass Balance, Reaction Analysis, or balance
  diagnostics, use `simpo-analyze-results` from the same Skills package.
  It uses the existing `get-calculation-result` command; a simple result read
  does not require the full analysis workflow.
- For a long-running BioModel/DataSet/Project mutation or asynchronous
  calculation preparation, read [Operation commands](references/operations.md).
- For water temperature, use the DataSet reference for `Environment`, `Unit.T`,
  and Pump θ; the BioModel reference for built-in Rate `T`; and the calculation
  reference for interpolation and averaging. T is not a Project Variable or a
  declared BioModel Parameter; preserve these inputs in normal JSON updates.

When a sensitivity request asks for parameter correlations, do not assume that
an OAT run includes them. Correlation output is opt-in: pass both
`--auto-plot` and `--auto-plot-correlation`, and ensure at least two Project
Variables have `Evaluation=true`. An empty correlation object is expected when
the switches are omitted or fewer than two parameters are evaluated; it does
not mean that all parameter correlations are zero.

For NSGA-II and ε-NSGA-II, review [Project optimization](references/dataset-and-project.md#project-optimization)
and [static or rolling control](references/calculation.md#nsga-ii-and-rolling-control).
One objective is sufficient. Optimization constraints are optional. For an
existing result read the saved Pareto solutions or full-run rolling outcomes
without scheduling new runs.

For SCE-UA estimation, use the `SCEUA` engine and read the calculation
reference for its shared initialization methods, reproducible seed switch,
Complex population sizing, Sub-complex evolution controls, evaluation budget,
and convergence constraints. The public local-evolution options are
`--sceua-subcomplex-size` (defaults to `dimension + 1`, and cannot exceed the
population per Complex) and `--sceua-evolution-steps` (defaults to the
population per Complex, and must be at least `1`). These are the public names
for the internal NPS and NSPL values: each evolution step selects a new
Sub-complex, applies one trial update, and writes the accepted result back to
the Complex before the next step. Projects created before these fields
existed use these defaults automatically; no database migration is required. The
default Complex count is `min(max(2, --threads), 8)`; the default convergence
settings are 10 Shuffles, `1e-4` objective tolerance, and `1e-4` parameter
tolerance. Objective and parameter convergence are an OR condition: either one
may stop the run. `--sceua-max-shuffles` is an optional outer-cycle cap and `0`
disables it. The common `--threads` option controls parallel work; there is no
separate SCE-UA thread option.

When a calculation uses a DataSet, distinguish the runtime initial-value rules:
`Solution.Variable.Value` sets the baseline for `Inflow` and `Flow`. The backend
computes the difference from each DataSet series' `time=0` value, adds that
difference to every row, and clips negative results. `Inflow` applies the
relevant `Conversion` coefficient before calculating the difference; that cell
may be a literal, formula, or BioModel Parameter such as `i_N_S_U` and should
remain symbolic when the selected BioModel defines it. `Flow` does not use a
Conversion coefficient. Keep `Measured` observations and `Environment`
temperatures unchanged; do not apply an Inflow/Flow offset. Record the expression and its
resolved value when explaining or comparing a calculation.

Read only the relevant references. Do not load the complete command manual for a
single operation.

## Related paper Skills and local tools

The ordinary SimpoCLI commands covered here do not require a user-installed
Python environment or Poppler. When `simpo-create-dataset` or
`simpo-create-project` must render PDF pages for figure digitization, those
Skills check for Python 3 and Poppler's `pdftoppm` before running their bundled
helpers. `pdfinfo` is optional when an explicit page range is supplied. Text,
tables, supplied images, and supplied digitizer exports do not require these
tools; missing tools pause only the affected figure step.

## Execute and verify

1. Resolve names to IDs with list commands when necessary. Traverse pagination
   until the target is found; never assume page 1 is complete.
2. Confirm exact IDs, names, states, versions, and files before a write. Explain
   material effects before running a command, especially Project synchronization
   during BioModel updates, releases, public visibility, calculation starts, and
   calculation stops.
   Do not run a read-only command solely to preflight Token scopes; let the
   requested command and backend perform that check.
3. Do not perform a write merely because the user asked how a command works.
   Execute it only when the user requested the state change. Require explicit
   direction before creating a Public Release.
4. Run the command without exposing credentials. Keep stdout available for JSON
   parsing; SimpoCLI writes progress and errors to stderr.
5. Parse the JSON response and verify task-specific success fields. Do not equate
   a zero exit code for calculation launch with calculation completion.
   For an asynchronous submission, retain `operationId` and poll its Operation;
   do not repeat the write while the original operation is queued or running.
6. On an ambiguous timeout or connection loss after a write, inspect current
   server state before retrying. Do not blindly repeat create, release, start, or
   stop operations.

## Report results

Report the command used with secrets omitted, the relevant object IDs and final
state, and any remaining uncertainty. Relay concise SIMPO domain errors without
dumping unrelated environment data. When asked for scripting help, use the
documented JSON on stdout and preserve stderr separately.
