---
title: Contributing
description: The ways to help Pocket ID, where each one happens, and what gets a pull request merged.
seoTitle: Contribute to Pocket ID
---

There's more than one way to help, and most of them need no code at all.
Pick the row that fits.

| You want to             | Go here                                                                                                                   |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------- |
| Report a bug            | The **🐛 Bug Report** form on [GitHub](https://github.com/pocket-id/pocket-id/issues/new/choose)                          |
| Suggest a feature       | The **🚀 Feature** form, same place                                                                                       |
| Ask a question          | [Discord](https://discord.gg/8wudU9KaxM) or [GitHub Discussions](https://github.com/pocket-id/pocket-id/discussions)      |
| Translate Pocket ID     | [Crowdin](https://crowdin.com/project/pocket-id), see [Translating](/docs/helping-out/translating)                        |
| Fix or add a docs page  | The [website repository](https://github.com/pocket-id/website), see [Documentation](/docs/helping-out/documentation)      |
| Write code              | A fork of [pocket-id/pocket-id](https://github.com/pocket-id/pocket-id), see [Development](/docs/helping-out/development) |
| Support the maintainers | [Sponsors](/docs/helping-out/sponsors)                                                                                    |

## Report a bug

Every bug starts with the form, since blank issues are turned off.
Fill in all of it, from the steps to reproduce to your version and database, and add the log if you have one.
The maintainers have to reproduce a bug before they can fix it.

:::danger[Security issues stay private]
Never open a public issue for a vulnerability.
Report it privately through [GitHub's vulnerability form](https://github.com/pocket-id/pocket-id/security/advisories/new) instead.
:::

## What gets a pull request merged

The [contribution guide](https://github.com/pocket-id/.github/blob/main/CONTRIBUTING.md) applies to every Pocket ID repository.
In short:

- **Talk first for a new feature.** Open an issue, or comment on an existing one, before you write the code.
  It saves you from building something that doesn't fit.
- **Write the title as a [Conventional Commit](https://www.conventionalcommits.org).** For example `fix: hide global audit log switch for non admin users`.
  The title ends up in the changelog.
- **Use the pull request template.** Fill in **What and why**, and tick both checkboxes under **Contributing Guidelines**.
- **Format and test before you push.** The commands are on the [Development](/docs/helping-out/development) page.
  The required check on GitHub is **CI success**.
- **Leave the translations alone.** Only `frontend/messages/en.json` may change in a pull request.
  The other languages come from Crowdin, and a pull request that edits one fails CI.

## Using AI tools

AI tools are welcome, as long as they help you build the change and don't build it for you.
Pasting a feature request into an AI tool and opening its output as a pull request isn't accepted.
The maintainers could do that themselves, so it doesn't help the project.

- **Put your own work into new features.** Prompt with thought, iterate, make the design decisions and review what comes out.
  Bug fixes are exempt from this one.
- **Understand every line.** You have to be able to explain what your code does and why, in your own words.
  "The AI wrote it" doesn't answer a reviewer's question.
- **Test it yourself.** Review and test everything by hand before you open the pull request.
  Don't take the AI's word that it works.
- **Write in your own words.** No AI-generated text in issues, comments or pull request descriptions.
  Walls of generated text make discussions harder, not easier.

:::caution
Feature pull requests that look like low-effort AI output may be closed without a detailed review.
:::

The pull request template asks you to confirm that you've read the full [AI usage policy](https://github.com/pocket-id/.github/blob/main/CONTRIBUTING.md#ai-usage-policy).
