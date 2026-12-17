import { test, expect, Page } from "@playwright/test";

interface Outcome { navigations: string[]; alerts: string[]; errors: string[]; dialogs: string[]; }

async function configure(page: Page, settings: Record<string, unknown>) {
    await page.evaluate(s => Object.assign((window as any).__harness, s), settings);
}

// Fires an action and waits until the extension has either navigated, alerted or failed.
async function invoke(page: Page, action: string, context: unknown): Promise<Outcome> {
    await page.evaluate(([a, c]) => {
        const h = (window as any).__harness;
        h.baseline = h.navigations.length + h.alerts.length + h.errors.length;
        (window as any).__invoke(a, c);
    }, [action, context] as const);
    await page.waitForFunction(() => {
        const h = (window as any).__harness;
        return h.navigations.length + h.alerts.length + h.errors.length > h.baseline;
    });
    return page.evaluate(() => (window as any).__harness);
}

function parse(url: string) {
    const match = /^tfs:\/\/ExcelRequirements\/(\w+)\?(.*)$/.exec(url);
    expect(match, `unexpected url: ${url}`).not.toBeNull();
    const params: Record<string, string> = {};
    match![2].split("&").forEach(pair => {
        const i = pair.indexOf("=");
        params[pair.slice(0, i)] = pair.slice(i + 1);
    });
    return { action: match![1], params };
}

test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForFunction(() => Object.keys((window as any).__harness.registered).length === 3);
});

test("openQueryAction produces an OpenQuery url", async ({ page }) => {
    const out = await invoke(page, "openQueryAction", { query: { id: "9d1f0a6e-1111-2222-3333-444455556666" } });
    expect(out.navigations).toHaveLength(1);
    const { action, params } = parse(out.navigations[0]);
    expect(action).toBe("OpenQuery");
    expect(params).toEqual({
        cn: "https://dev.azure.com/contoso/",
        proj: "My%20Project",
        qid: "9d1f0a6e-1111-2222-3333-444455556666"
    });
});

test("toolbar action produces an OpenQuery url for saved queries", async ({ page }) => {
    const out = await invoke(page, "openQueryOnToolbarAction", { query: { id: "saved-id", wiql: "select [System.Id]" } });
    expect(parse(out.navigations[0]).params.qid).toBe("saved-id");
});

test("toolbar action refuses well-known queries", async ({ page }) => {
    const out = await invoke(page, "openQueryOnToolbarAction", {
        query: { id: "a2108d31-086c-4fb0-afda-097e4cc46df4", wiql: "select [System.Id]" }
    });
    expect(out.navigations).toEqual([]);
    expect(out.alerts[0]).toContain("queries must be saved");
});

for (const [shape, context, wid] of [
    ["ids", { ids: [10, 11] }, "10,11"],
    ["workItemIds", { workItemIds: [20, 21, 22] }, "20,21,22"],
    ["workItemId", { workItemId: 30 }, "30"],
    ["id", { id: 40 }, "40"]
] as const) {
    test(`openWorkItemsAction reads ids from ${shape}`, async ({ page }) => {
        const out = await invoke(page, "openWorkItemsAction", { ...context, columns: ["System.Id", "System.Title"] });
        const { action, params } = parse(out.navigations[0]);
        expect(action).toBe("OpenItems");
        expect(params.wid).toBe(wid);
        expect(params.columns).toBe("System.Id,System.Title");
        expect(params.proj).toBe("My%20Project");
    });
}

test("openWorkItemsAction omits columns when none are provided", async ({ page }) => {
    const out = await invoke(page, "openWorkItemsAction", { ids: [1] });
    expect(parse(out.navigations[0]).params).not.toHaveProperty("columns");
});

test("project names with spaces are url encoded", async ({ page }) => {
    await configure(page, { project: { id: "p", name: "Fabrikam Fiber Team" } });
    const out = await invoke(page, "openWorkItemsAction", { ids: [1] });
    expect(parse(out.navigations[0]).params.proj).toBe("Fabrikam%20Fiber%20Team");
});

test("no project context alerts instead of navigating", async ({ page }) => {
    await configure(page, { project: undefined });
    const out = await invoke(page, "openWorkItemsAction", { ids: [1] });
    expect(out.navigations).toEqual([]);
    expect(out.alerts[0]).toContain("Not a valid project context");
});

test("too many work items fails without navigating", async ({ page }) => {
    const ids = Array.from({ length: 400 }, (_, i) => 100000 + i);
    const out = await invoke(page, "openWorkItemsAction", { ids });
    expect(out.navigations).toEqual([]);
    expect(out.errors[0]).toContain("exceeds the maxlength");
});

test("shows the requirements dialog through the messages service", async ({ page }) => {
    const out = await invoke(page, "openWorkItemsAction", { ids: [1] });
    expect(out.dialogs).toEqual(["Open in Excel"]);
});

test("falls back to the page layout dialog when the messages service is unavailable", async ({ page }) => {
    await configure(page, { messagesServiceAvailable: false });
    await invoke(page, "openWorkItemsAction", { ids: [1] });
    await page.waitForFunction(() => (window as any).__harness.dialogs.length === 1);
    expect(await page.evaluate(() => (window as any).__harness.dialogs)).toEqual(["Open in Excel"]);
});

test("harness page displays the captured url for manual testing", async ({ page }) => {
    await page.click("#invoke");
    await expect(page.locator("#navigations code")).toHaveText(
        "tfs://ExcelRequirements/OpenItems?cn=https://dev.azure.com/contoso/&proj=My%20Project&wid=1,2,3&columns=System.Id,System.Title");
});
