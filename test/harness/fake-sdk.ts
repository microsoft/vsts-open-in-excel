// Stand-in for azure-devops-extension-sdk used by the local harness. The real extension code
// runs unchanged against it; everything the host would normally do is recorded on window.__harness.
import { CommonServiceIds } from "./service-ids";

interface Harness {
    project: { id: string; name: string } | undefined;
    collectionUri: string;
    messagesServiceAvailable: boolean;
    registered: Record<string, { execute: (context: any) => any }>;
    navigations: string[];
    alerts: string[];
    errors: string[];
    dialogs: string[];
    closedDialogs: number;
}

const w = window as any;
const harness: Harness = (w.__harness = {
    project: { id: "project-1", name: "My Project" },
    collectionUri: "https://dev.azure.com/contoso/",
    messagesServiceAvailable: true,
    registered: {},
    navigations: [],
    alerts: [],
    errors: [],
    dialogs: [],
    closedDialogs: 0
});

w.alert = (message: string) => { harness.alerts.push(String(message)); };
window.addEventListener("unhandledrejection", e => {
    harness.errors.push(String((e.reason && e.reason.message) || e.reason));
});

export function init() { }

export function register(id: string, factory: () => any) {
    harness.registered[id] = factory();
}

export async function getService(id: string): Promise<any> {
    switch (id) {
        case CommonServiceIds.ProjectPageService:
            return { getProject: async () => harness.project };
        case CommonServiceIds.LocationService:
            return { getServiceLocation: async () => harness.collectionUri };
        case CommonServiceIds.HostNavigationService:
            return { navigate: (url: string) => { harness.navigations.push(url); } };
        case CommonServiceIds.GlobalMessagesService:
            if (!harness.messagesServiceAvailable) {
                throw new Error("GlobalMessagesService not available");
            }
            return {
                addDialog: (options: any) => { harness.dialogs.push(options.title); },
                closeDialog: () => { harness.closedDialogs++; }
            };
        case CommonServiceIds.HostPageLayoutService:
            return { openMessageDialog: (_message: string, options: any) => { harness.dialogs.push(options.title); } };
        default:
            throw new Error(`Unmocked service: ${id}`);
    }
}
