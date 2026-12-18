import { describe, it, expect, vi, beforeEach } from "vitest";
import { CommonServiceIds } from "azure-devops-extension-api";

const services: Record<string, any> = {};

vi.mock("azure-devops-extension-sdk", () => ({
    getService: vi.fn((id: string) => Promise.resolve(services[id]))
}));

import {
    generateUrl,
    isSupportedQueryId,
    queryExclusionList,
    openQueryAction,
    openQueryOnToolbarAction,
    openWorkItemsAction
} from "../../src/app";

const flush = () => new Promise(resolve => setTimeout(resolve, 0));

describe("isSupportedQueryId", () => {
    it("rejects every well-known query id, case-insensitively", () => {
        for (const id of queryExclusionList) {
            expect(isSupportedQueryId(id)).toBe(false);
            expect(isSupportedQueryId(id.toLowerCase())).toBe(false);
        }
    });

    it("accepts a saved query id", () => {
        expect(isSupportedQueryId("11111111-2222-3333-4444-555555555555")).toBe(true);
    });

    it("rejects an empty id", () => {
        expect(isSupportedQueryId("")).toBeFalsy();
    });
});

describe("generateUrl", () => {
    it("builds an OpenQuery url", () => {
        expect(generateUrl("OpenQuery", "https://dev.azure.com/contoso/", "Proj", "abc"))
            .toBe("tfs://ExcelRequirements/OpenQuery?cn=https://dev.azure.com/contoso/&proj=Proj&qid=abc");
    });

    it("builds an OpenItems url with comma separated ids and columns", () => {
        expect(generateUrl("OpenItems", "https://c/", "Proj", undefined, [1, 2, 3], ["System.Id", "System.Title"]))
            .toBe("tfs://ExcelRequirements/OpenItems?cn=https://c/&proj=Proj&wid=1,2,3&columns=System.Id,System.Title");
    });

    it("omits columns when none are given", () => {
        expect(generateUrl("OpenItems", "https://c/", "Proj", undefined, [7], [])).not.toContain("columns=");
    });

    it("requires wids for OpenItems and qid for OpenQuery", () => {
        expect(() => generateUrl("OpenItems", "c", "p")).toThrow(/wids/);
        expect(() => generateUrl("OpenQuery", "c", "p")).toThrow(/qid/);
    });

    it("rejects unsupported actions", () => {
        expect(() => generateUrl("Nope", "c", "p")).toThrow(/Unsupported action/);
    });

    it("rejects urls longer than 2000 characters", () => {
        const wids = Array.from({ length: 400 }, (_, i) => 100000 + i);
        expect(() => generateUrl("OpenItems", "https://c/", "p", undefined, wids)).toThrow(/maxlength/);
    });
});

describe("actions", () => {
    const navigate = vi.fn();
    const alertFn = vi.fn();
    let project: any;

    beforeEach(() => {
        navigate.mockReset();
        alertFn.mockReset();
        project = { id: "p1", name: "My Project" };
        vi.stubGlobal("alert", alertFn);
        vi.stubGlobal("sessionStorage", { getItem: () => "1", setItem: () => undefined });
        vi.spyOn(console, "log").mockImplementation(() => undefined);
        services[CommonServiceIds.ProjectPageService] = { getProject: async () => project };
        services[CommonServiceIds.LocationService] = { getServiceLocation: async () => "https://dev.azure.com/contoso/" };
        services[CommonServiceIds.HostNavigationService] = { navigate };
    });

    it("openQueryAction navigates to an OpenQuery url with an encoded project", async () => {
        await openQueryAction.execute({ query: { id: "qid-1" } as any });
        await flush();
        expect(navigate).toHaveBeenCalledWith(
            "tfs://ExcelRequirements/OpenQuery?cn=https://dev.azure.com/contoso/&proj=My%20Project&qid=qid-1");
    });

    it.each([
        ["A & B", "A%20%26%20B"],
        ["C# Team", "C%23%20Team"],
        ["a+b", "a%2Bb"],
    ])("openQueryAction fully encodes special characters in project name %j", async (name, encoded) => {
        project = { id: "p1", name };
        await openQueryAction.execute({ query: { id: "qid-1" } as any });
        await flush();
        expect(navigate).toHaveBeenCalledWith(
            `tfs://ExcelRequirements/OpenQuery?cn=https://dev.azure.com/contoso/&proj=${encoded}&qid=qid-1`);
    });

    it("openQueryAction alerts when the query is not saved", async () => {
        await openQueryAction.execute({});
        await flush();
        expect(alertFn).toHaveBeenCalledOnce();
        expect(navigate).not.toHaveBeenCalled();
    });

    it("openQueryAction alerts when there is no project", async () => {
        project = undefined;
        await openQueryAction.execute({ query: { id: "qid-1" } as any });
        await flush();
        expect(alertFn).toHaveBeenCalledWith(expect.stringContaining("project"));
        expect(navigate).not.toHaveBeenCalled();
    });

    it("openQueryOnToolbarAction skips well-known queries", async () => {
        await openQueryOnToolbarAction.execute({
            query: { id: queryExclusionList[0], wiql: "select 1" } as any
        });
        await flush();
        expect(alertFn).toHaveBeenCalledOnce();
        expect(navigate).not.toHaveBeenCalled();
    });

    it("openQueryOnToolbarAction navigates for a saved query", async () => {
        await openQueryOnToolbarAction.execute({ query: { id: "saved", wiql: "select 1" } as any });
        await flush();
        expect(navigate).toHaveBeenCalledWith(expect.stringContaining("OpenQuery?"));
        expect(navigate).toHaveBeenCalledWith(expect.stringContaining("&qid=saved"));
    });

    it.each([
        ["ids", { ids: [1, 2] }, "1,2"],
        ["workItemIds", { workItemIds: [3, 4] }, "3,4"],
        ["workItemId", { workItemId: 5 }, "5"],
        ["id", { id: 6 }, "6"]
    ])("openWorkItemsAction reads work item ids from %s", async (_name, context, expected) => {
        await openWorkItemsAction.execute({ ...context, columns: ["System.Title"] });
        await flush();
        expect(navigate).toHaveBeenCalledWith(expect.stringContaining(`&wid=${expected}&columns=System.Title`));
    });

    it("openWorkItemsAction rejects when no ids are provided", async () => {
        await expect(openWorkItemsAction.execute({ workItemId: 0 })).rejects.toThrow(/wids/);
        expect(navigate).not.toHaveBeenCalled();
    });
});
