"""Turn the options panel's switches into run.py's argv.

Separate from the table that declares them, because the table is an inventory
and this is a translation, and the translation is the half that can be wrong in
a way nobody sees. A switch mapped to a flag run.py does not have produces a
run that dies on argparse; a switch silently dropped produces a run that
ignores you.

Order is deterministic on purpose. The job log records the argv, so two runs
asked for the same thing have to read the same, or a diff of two logs is noise.
"""
from app.services.options import DEFAULTS, MECHANISM


def for_run(options):
    """-> the run.py arguments these switches imply, `--skip` included.

    The whole fragment rather than a skip list, so the caller splices it in and
    does not have to know which mechanisms exist. Both callers (the dry-run
    plan and the real start) then pass byte-identical arguments, which is what
    makes the plan a plan rather than an estimate.
    """
    skip, flags, repeated = [], [], {}
    for key, default in DEFAULTS.items():
        on = bool(options.get(key, default))
        how = MECHANISM[key]
        if how == "unsupported":
            # Accepted and ignored, so a preset saved by a later version does
            # not break a run here. The UI is what tells you it does nothing.
            continue
        verb, _, arg = how.partition(":")
        if verb == "skip":
            if not on:
                skip.extend(arg.split(","))
        elif verb == "off":
            if not on:
                flags.append(arg)
        elif verb == "on":
            if on:
                # `--giveback acoustid lrclib`, not the flag twice: run.py
                # takes nargs="+" there, and giveback.py refuses --submit
                # unless a destination is named, so both switches on has to
                # arrive as one flag carrying both.
                flag, _, value = arg.partition("=")
                repeated.setdefault(flag, []).append(value)
        elif verb == "template":
            if not on:
                flags += ["--name-template", arg]
        else:
            raise ValueError(f"unknown mechanism for {key}: {how}")

    out = []
    if skip:
        out += ["--skip", *sorted(set(skip))]
    out += _paired(flags)
    for flag in sorted(repeated):
        out += [flag, *sorted(set(repeated[flag]))]
    return out


def _paired(flags):
    """-> `flags` sorted, without separating a flag from its value.

    `--name-template` is the only two-token entry, and a plain sort would put
    `{source}` somewhere else in the list entirely, where run.py reads it as a
    music folder and exits.
    """
    pairs, i = [], 0
    while i < len(flags):
        if flags[i] == "--name-template":
            pairs.append((flags[i], flags[i + 1]))
            i += 2
        else:
            pairs.append((flags[i],))
            i += 1
    return [token for pair in sorted(pairs) for token in pair]
