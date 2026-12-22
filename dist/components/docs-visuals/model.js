function record(value) {
    return typeof value === "object" && value !== null && !Array.isArray(value);
}
function text(value) {
    return typeof value === "string" && value.trim().length > 0;
}
function items(value) {
    return Array.isArray(value) && value.length > 0 && value.length <= 32;
}
/** Parse a fenced code block's language and body. Invalid examples stay code. */
export function parseDocsVisual(language, source) {
    if (![
        "farthershore-flow",
        "farthershore-journey",
        "farthershore-chart",
    ].includes(language) ||
        source.length > 32768)
        return null;
    let input;
    try {
        input = JSON.parse(source);
    }
    catch {
        return null;
    }
    if (!record(input) ||
        !text(input.title) ||
        (input.summary !== undefined && !text(input.summary)))
        return null;
    const caption = {
        title: input.title,
        ...(input.summary !== undefined && { summary: input.summary }),
    };
    if (language === "farthershore-chart") {
        if (!items(input.data) || (input.unit !== undefined && !text(input.unit)))
            return null;
        const data = [];
        for (const point of input.data) {
            if (!record(point) ||
                !text(point.label) ||
                typeof point.value !== "number" ||
                !Number.isFinite(point.value))
                return null;
            data.push({ label: point.label, value: point.value });
        }
        return {
            kind: "chart",
            ...caption,
            ...(input.unit !== undefined && { unit: input.unit }),
            data,
        };
    }
    if (!items(input.steps))
        return null;
    if (language === "farthershore-flow") {
        return input.steps.every(text)
            ? { kind: "flow", ...caption, steps: input.steps }
            : null;
    }
    const steps = [];
    for (const step of input.steps) {
        if (!record(step) || !text(step.title) || !text(step.detail))
            return null;
        steps.push({ title: step.title, detail: step.detail });
    }
    return { kind: "journey", ...caption, steps };
}
