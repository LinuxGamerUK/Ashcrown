# Teardown

This repository is the file inventory. Source, art, exports, and design notes for Ashcrown live here and nowhere else.

## Today

- No operating-system package has been installed for this project.
- The only dependency is `three`, installed inside this repository with npm. `node_modules/` is gitignored. Deleting the project directory removes it.
- No hosted runtime exists. There is no container, no data directory, and no hostname.
- Deleting the project directory removes every project file, including `node_modules/` and generated maps under `data/`. `data/` is gitignored. It is not uploaded.

## If a hosted test is added later

It will be exactly one container and one data directory, used by nothing else. Static files and the simulation ship together into that container's own tree.

Removing it means all of the following, and nothing else:

1. Stop and delete that container.
2. Delete its data directory.
3. Delete its hostname.

Do not restart, edit, or delete any other service while doing this.

## Art tools

Blender is the intended tool and is not installed for this project. Generative 3D models are not part of the pipeline. If a tool is later installed only for Ashcrown, it gets a line in this file: what, where, and the command that removes it.
