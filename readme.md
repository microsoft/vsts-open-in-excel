Use this extension for bulk editing work items, or to leverage Excel tools to analyze and visualize a large number of work items. Work items that are opened in Excel can be edited and published back to Azure DevOps with a single click. Once you are ready to publish your changes, simply hit "Publish" from Excel to sync your changes back to Azure DevOps. 

> **Note:** This extension requires Microsoft Excel, and an installed version of Visual Studio or the free Azure DevOps Office Integration client.
> Click [here](https://aka.ms/devopsexcel) to learn more.

If you are using an older version of Azure DevOps Server/Team Foundation Server (2019 or earlier), the compatible extension is published as [Azure DevOps Open in Excel 2019](https://marketplace.visualstudio.com/items?itemName=blueprint.vsts-open-work-items-in-excel-2019). 

# Documentation 

The extension is documented [here](details.md#documentation).

# Support

## How to file issues and get help

This project uses [GitHub Issues](https://github.com/microsoft/vsts-open-in-excel/issues) to track bugs and feature requests. Please search the existing issues before filing new issues to avoid duplicates. For new issues, file your bug or feature request as a new Issue. 

## Microsoft Support Policy

Support for this project is limited to the resources listed above.

# Testing

Node.js 24 or later is required for development and testing.

Tests run without Excel or Azure DevOps; the host is mocked and the `tfs://` URL the extension would hand to Excel is captured instead of launched.

- `npm run test:unit` - Vitest unit tests for `src/app.ts` (URL generation, actions with a mocked SDK).
- `npm run test:browser` - Playwright browser tests against a local harness page (not true end-to-end: the Azure DevOps host and Excel are faked). Needs a browser: run `npx playwright install chromium`, or set `PW_CHANNEL=msedge` (or `chrome`) to use an installed one.
- `npm run harness` - builds the extension against the fake host and serves it at http://localhost:3100. Pick an action, edit the context JSON, click **Invoke**, and inspect the captured `tfs://` URL.
- `npm test` - runs unit and browser tests.

# Contributing

We welcome contributions to the extension. If you would like to contribute, please fork the repository and create a pull request with your changes. Your contributions help enhance the functionality and usability of the extension for the entire community.

**Note:** do not publish the extension as a public extension under a different publisher as this will create a clone of the extension and it will be unclear to the 
community which one to use. If you feel you don't want to contribute to this repository then publish a private version for your use-case.

Check out https://learn.microsoft.com/en-us/azure/devops/extend/get-started to learn how to develop Azure DevOps extensions.

## About Microsoft DevLabs

Microsoft DevLabs is an outlet for experiments from Microsoft, experiments that represent some of the latest ideas around developer tools. Solutions in this 
category are designed for broad usage, and you are encouraged to use and provide feedback on them; however, these extensions are not supported nor are any 
commitments made as to their longevity.