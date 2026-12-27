import type { Api } from "../../../../types";
import { buildTaskTree, groupTasksByProject, groupTasksBySection } from "./utils";

describe(`${buildTaskTree.name}()`, () => {
  const task = (id: string, childOrder: number, parentId?: string): Api.Task => ({
    id,
    childOrder,
    parentId,
    content: id,
    projectId: "project",
    sectionId: undefined,
  });

  test("親子を並べ替え、複数階層のツリーを作る", () => {
    const parent = task("parent", 2);
    const child = task("child", 3, "parent");
    const grandchild = task("grandchild", 1, "child");
    const sibling = task("sibling", 1, "parent");
    const first = task("first", 1);
    expect(buildTaskTree([child, grandchild, parent, sibling, first])).toEqual([
      { task: first, children: [] },
      {
        task: parent,
        children: [
          { task: sibling, children: [] },
          { task: child, children: [{ task: grandchild, children: [] }] },
        ],
      },
    ]);
  });

  test("親がフィルター結果にないタスクも表示する", () => {
    const orphan = task("orphan", 1, "absent");
    expect(buildTaskTree([orphan])).toEqual([{ task: orphan, children: [] }]);
  });
});

describe(`${groupTasksBySection.name}()`, () => {
  const SECTION_1: Api.Section = {
    id: "sec-100",
    name: "Section 1",
    sectionOrder: 0,
  };
  const SECTION_2: Api.Section = {
    id: "sec-200",
    name: "Section 2",
    sectionOrder: 1,
  };

  const toTask = (
    task: Pick<Api.Task, "id" | "childOrder" | "sectionId">,
  ): Api.Task => ({
    ...task,
    content: "",
    projectId: "project-100",
  });

  const cases: {
    name: string;
    input: Parameters<typeof groupTasksBySection>[0];
    expected: ReturnType<typeof groupTasksBySection>;
  }[] = [
    {
      name: "basic",
      input: {
        tasks: [
          toTask({ id: "id-100", childOrder: 1, sectionId: "sec-100" }),
          toTask({ id: "id-200", childOrder: 2, sectionId: undefined }),
          toTask({ id: "id-300", childOrder: 3, sectionId: undefined }),
          toTask({ id: "id-400", childOrder: 4, sectionId: "sec-100" }),
          toTask({ id: "id-500", childOrder: 50, sectionId: "sec-200" }),
          toTask({ id: "id-600", childOrder: 6, sectionId: "sec-200" }),
        ],
        sections: [SECTION_2, SECTION_1],
      },
      expected: [
        {
          section: undefined,
          tasks: [
            toTask({ id: "id-200", childOrder: 2, sectionId: undefined }),
            toTask({ id: "id-300", childOrder: 3, sectionId: undefined }),
          ],
        },
        {
          section: SECTION_1,
          tasks: [
            toTask({ id: "id-100", childOrder: 1, sectionId: "sec-100" }),
            toTask({ id: "id-400", childOrder: 4, sectionId: "sec-100" }),
          ],
        },
        {
          section: SECTION_2,
          tasks: [
            toTask({ id: "id-600", childOrder: 6, sectionId: "sec-200" }),
            toTask({ id: "id-500", childOrder: 50, sectionId: "sec-200" }),
          ],
        },
      ],
    },
    {
      name: "empty tasks",
      input: { tasks: [], sections: [] },
      expected: [],
    },
    {
      name: "empty section",
      input: {
        tasks: [toTask({ id: "id-100", childOrder: 0, sectionId: undefined })],
        sections: [SECTION_1],
      },
      expected: [
        {
          section: undefined,
          tasks: [toTask({ id: "id-100", childOrder: 0, sectionId: undefined })],
        },
      ],
    },
    {
      name: "only undefined sections",
      input: {
        tasks: [toTask({ id: "id-100", childOrder: 0, sectionId: undefined })],
        sections: [],
      },
      expected: [
        {
          section: undefined,
          tasks: [toTask({ id: "id-100", childOrder: 0, sectionId: undefined })],
        },
      ],
    },
    {
      name: "section doesn't exist",
      input: {
        tasks: [
          toTask({ id: "id-100", childOrder: 0, sectionId: undefined }),
          toTask({ id: "id-200", childOrder: 1, sectionId: "nullSection" }),
        ],
        sections: [],
      },
      expected: [
        {
          section: undefined,
          tasks: [toTask({ id: "id-100", childOrder: 0, sectionId: undefined })],
        },
      ],
    },
  ];
  test.each(cases)("$name", ({ input, expected }) =>
    expect(groupTasksBySection(input)).toEqual(expected),
  );
});

describe(`${groupTasksByProject.name}()`, () => {
  const PROJECT_1: Api.Project = {
    id: "project-100",
    name: "Project 1",
    childOrder: 0,
  };

  const toTask = (
    task: Pick<Api.Task, "id" | "childOrder" | "projectId">,
  ): Api.Task => ({
    ...task,
    content: "",
    sectionId: "section-200",
  });

  const cases: {
    name: string;
    input: Parameters<typeof groupTasksByProject>[0];
    expected: ReturnType<typeof groupTasksByProject>;
  }[] = [
    {
      name: "basic",
      input: {
        tasks: [toTask({ id: "id-100", childOrder: 0, projectId: "project-100" })],
        projects: [PROJECT_1],
      },
      expected: [
        {
          project: PROJECT_1,
          tasks: [toTask({ id: "id-100", childOrder: 0, projectId: "project-100" })],
        },
      ],
    },
    {
      name: "存在しない project id は除外する（project を消しても、しばらく API 側でキャッシュされる可能性あるので）",
      input: {
        tasks: [toTask({ id: "id-100", childOrder: 0, projectId: "nullProject" })],
        projects: [],
      },
      expected: [],
    },
  ];
  test.each(cases)("$name", ({ input, expected }) =>
    expect(groupTasksByProject(input)).toEqual(expected),
  );
});
