#!/usr/bin/env python3
"""Generate an Element Plus only thin copy of vue-vben-admin."""

from __future__ import annotations

import argparse
import json
import re
import shutil
import subprocess
import sys
from pathlib import Path


SOURCE_ROOT = Path(__file__).resolve().parent
DEFAULT_TARGET = SOURCE_ROOT.parent / "vue-vben-admin-thin"

COPY_IGNORE = {
    ".git",
    ".nitro",
    ".output",
    ".turbo",
    ".vite",
    ".vitepress",
    "__pycache__",
    "coverage",
    "dist",
    "node_modules",
    "playwright-report",
    "test-results",
}

REMOVE_PATHS = (
    "apps/web-antd",
    "apps/web-antdv-next",
    "apps/web-naive",
    "apps/web-tdesign",
    "docs",
    "playground",
    "packages/styles/src/antd",
    "packages/styles/src/antdv-next",
    "packages/styles/src/naive",
    "packages/icons/src/svg/icons/antdv-logo.svg",
    "packages/icons/src/svg/icons/antdv-next-logo.svg",
    "packages/icons/src/svg/icons/tdesign-logo.svg",
    "internal/vite-config/src/plugins/inject-app-loading/default-loading-antd.html",
)

ROOT_SCRIPT_REMOVE = {
    "build:antd",
    "build:antdv-next",
    "build:docs",
    "build:naive",
    "build:play",
    "build:tdesign",
    "dev:antd",
    "dev:antdv-next",
    "dev:docs",
    "dev:naive",
    "dev:play",
    "dev:tdesign",
}

WORKSPACE_LINES_REMOVE = {
    "  - docs",
    "  - playground",
}

CATALOG_LINES_REMOVE = {
    "  ant-design-vue:",
    "  antdv-next:",
    "  naive-ui:",
    "  tdesign-vue-next:",
}

DEMO_LOCALE_KEYS_REMOVE = {
    "antdv",
    "antdv-next",
    "element-plus",
    "naive-ui",
    "tdesign",
}


def log(message: str) -> None:
    print(f"[thin] {message}")


def load_json(path: Path) -> object:
    with path.open("r", encoding="utf-8") as file:
        return json.load(file)


def dump_json(path: Path, data: object) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as file:
        json.dump(data, file, ensure_ascii=False, indent=2)
        file.write("\n")


def write_text(path: Path, text: str) -> None:
    with path.open("w", encoding="utf-8", newline="\n") as file:
        file.write(text)


def ensure_safe_target(target: Path, force: bool) -> None:
    target = target.resolve()
    if target == SOURCE_ROOT:
        raise SystemExit("Target cannot be the source repository.")
    try:
        target.relative_to(SOURCE_ROOT)
    except ValueError:
        pass
    else:
        raise SystemExit("Target must not be inside the source repository.")

    if not target.exists():
        return
    if not force:
        raise SystemExit(f"Target already exists: {target}. Use --force to overwrite.")
    log(f"remove existing target: {target}")
    shutil.rmtree(target)


def copy_source(target: Path) -> None:
    def ignore(_dir: str, names: list[str]) -> set[str]:
        return {name for name in names if name in COPY_IGNORE}

    log(f"copy source to: {target}")
    shutil.copytree(SOURCE_ROOT, target, ignore=ignore)


def remove_paths(target: Path) -> None:
    for relative_path in REMOVE_PATHS:
        path = target / relative_path
        if path.is_dir():
            shutil.rmtree(path)
            log(f"removed directory: {relative_path}")
        elif path.is_file():
            path.unlink()
            log(f"removed file: {relative_path}")


def update_root_package(target: Path) -> None:
    path = target / "package.json"
    data = load_json(path)
    if isinstance(data, dict):
        data["name"] = "vue-vben-admin-thin"
        scripts = data.get("scripts")
        if isinstance(scripts, dict):
            for script in ROOT_SCRIPT_REMOVE:
                scripts.pop(script, None)
            scripts["dev"] = "pnpm -F @vben/web-ele run dev"
            scripts["preview"] = "pnpm -F @vben/web-ele run preview"
    dump_json(path, data)
    log("updated package.json scripts")


def update_workspace(target: Path) -> None:
    path = target / "pnpm-workspace.yaml"
    lines = path.read_text(encoding="utf-8").splitlines()
    kept: list[str] = []
    for line in lines:
        if line in WORKSPACE_LINES_REMOVE:
            continue
        if any(line.startswith(prefix) for prefix in CATALOG_LINES_REMOVE):
            continue
        kept.append(line)
    write_text(path, "\n".join(kept) + "\n")
    log("updated pnpm-workspace.yaml")


def update_styles_package(target: Path) -> None:
    path = target / "packages/styles/package.json"
    data = load_json(path)
    if isinstance(data, dict):
        exports = data.get("exports")
        if isinstance(exports, dict):
            for key in ("./antd", "./antdv-next", "./naive"):
                exports.pop(key, None)
    dump_json(path, data)
    log("updated @vben/styles exports")


def update_turbo(target: Path) -> None:
    path = target / "turbo.json"
    data = load_json(path)
    dump_json(path, data)
    log("updated turbo.json")


def update_code_workspace(target: Path) -> None:
    path = target / "vben-admin.code-workspace"
    if not path.exists():
        return
    data = load_json(path)
    deleted_roots = {
        "apps/web-antd",
        "apps/web-antdv-next",
        "apps/web-naive",
        "apps/web-tdesign",
        "docs",
        "playground",
    }
    if isinstance(data, dict):
        folders = data.get("folders")
        if isinstance(folders, list):
            data["folders"] = [
                folder
                for folder in folders
                if not (
                    isinstance(folder, dict)
                    and isinstance(folder.get("path"), str)
                    and folder["path"].replace("\\", "/") in deleted_roots
                )
            ]
    dump_json(path, data)
    log("updated vben-admin.code-workspace")


def update_launch_json(target: Path) -> None:
    path = target / ".vscode/launch.json"
    if not path.exists():
        return
    data = load_json(path)
    if isinstance(data, dict):
        configs = data.get("configurations")
        if isinstance(configs, list):
            data["configurations"] = [
                config
                for config in configs
                if isinstance(config, dict)
                and "apps/web-ele" in str(config.get("webRoot", "")).replace("\\", "/")
            ]
    dump_json(path, data)
    log("updated .vscode/launch.json")


def update_vben_route(target: Path) -> None:
    path = target / "apps/web-ele/src/router/routes/modules/vben.ts"
    write_text(
        path,
        """import type { RouteRecordRaw } from 'vue-router';

import { VBEN_DOC_URL, VBEN_GITHUB_URL, VBEN_LOGO_URL } from '@vben/constants';

import { IFrameView } from '#/layouts';
import { $t } from '#/locales';

const routes: RouteRecordRaw[] = [
  {
    meta: {
      badgeType: 'dot',
      icon: VBEN_LOGO_URL,
      order: 9998,
      title: $t('demos.vben.title'),
    },
    name: 'VbenProject',
    path: '/vben-admin',
    children: [
      {
        name: 'VbenDocument',
        path: '/vben-admin/document',
        component: IFrameView,
        meta: {
          icon: 'lucide:book-open-text',
          link: VBEN_DOC_URL,
          title: $t('demos.vben.document'),
        },
      },
      {
        name: 'VbenGithub',
        path: '/vben-admin/github',
        component: IFrameView,
        meta: {
          icon: 'mdi:github',
          link: VBEN_GITHUB_URL,
          title: 'Github',
        },
      },
    ],
  },
  {
    name: 'VbenAbout',
    path: '/vben-admin/about',
    component: () => import('#/views/_core/about/index.vue'),
    meta: {
      icon: 'lucide:copyright',
      title: $t('demos.vben.about'),
      order: 9999,
    },
  },
  {
    name: 'Profile',
    path: '/profile',
    component: () => import('#/views/_core/profile/index.vue'),
    meta: {
      icon: 'lucide:user',
      hideInMenu: true,
      title: $t('page.auth.profile'),
    },
  },
];

export default routes;
""")
    log("updated web-ele vben route")


def update_demo_locales(target: Path) -> None:
    for relative_path in (
        "apps/web-ele/src/locales/langs/en-US/demos.json",
        "apps/web-ele/src/locales/langs/zh-CN/demos.json",
    ):
        path = target / relative_path
        data = load_json(path)
        if isinstance(data, dict):
            vben = data.get("vben")
            if isinstance(vben, dict):
                for key in DEMO_LOCALE_KEYS_REMOVE:
                    vben.pop(key, None)
        dump_json(path, data)
    log("updated web-ele demo locales")


def update_shared_constants(target: Path) -> None:
    path = target / "packages/@core/base/shared/src/constants/vben.ts"
    text = path.read_text(encoding="utf-8")
    remove_lines = (
        "export const VBEN_ANTDV_NEXT_PREVIEW_URL = 'https://antdv-next.vben.pro';",
        "export const VBEN_NAIVE_PREVIEW_URL = 'https://naive.vben.pro';",
        "export const VBEN_ANT_PREVIEW_URL = 'https://ant.vben.pro';",
        "export const VBEN_TD_PREVIEW_URL = 'https://tdesign.vben.pro';",
    )
    for line in remove_lines:
        text = text.replace(line + "\n\n", "")
        text = text.replace(line + "\n", "")
    write_text(path, text)
    log("updated shared vben constants")


def update_loading_template(target: Path) -> None:
    path = target / "internal/vite-config/src/plugins/inject-app-loading/default-loading.html"
    if not path.exists():
        return
    text = path.read_text(encoding="utf-8")
    text = text.replace(
        "/* same as ant-design-vue/dist/reset.css setting, avoid the title line-height changed */",
        "/* keep the title line-height stable before the app styles load */",
    )
    write_text(path, text)
    log("updated default loading template")


def update_form_comments(target: Path) -> None:
    path = target / "packages/@core/ui-kit/form-ui/src/types.ts"
    if not path.exists():
        return
    text = path.read_text(encoding="utf-8")
    text = text.replace(
        "   * 所有表单项的空状态值,默认都是undefined，naive-ui的空状态值是null",
        "   * 所有表单项的空状态值，默认都是 undefined。",
    )
    write_text(path, text)
    log("updated form comments")


def update_backend_mock_data(target: Path) -> None:
    path = target / "apps/backend-mock/utils/mock-data.ts"
    if not path.exists():
        return
    text = path.read_text(encoding="utf-8")
    text = re.sub(
        r"\nconst createDemosMenus[\s\S]*?\n};\n\nexport const MOCK_MENUS",
        "\nexport const MOCK_MENUS",
        text,
        count=1,
    )
    text = text.replace(
        "menus: [...dashboardMenus, ...createDemosMenus('super')]",
        "menus: dashboardMenus",
    )
    text = text.replace(
        "menus: [...dashboardMenus, ...createDemosMenus('admin')]",
        "menus: dashboardMenus",
    )
    text = text.replace(
        "menus: [...dashboardMenus, ...createDemosMenus('user')]",
        "menus: dashboardMenus",
    )
    text = text.replace(
        """      {
        id: 903,
        pid: 9,
        name: 'VbenAntdv',
        path: '/vben-admin/antdv',
        component: 'IFrameView',
        type: 'link',
        status: 0,
        meta: {
          icon: 'carbon:hexagon-vertical-solid',
          badgeType: 'dot',
          link: 'https://ant.vben.pro',
          title: 'demos.vben.antdv',
        },
      },
""",
        "",
    )
    write_text(path, text)
    log("updated backend mock menus")


def update_svg_exports(target: Path) -> None:
    path = target / "packages/icons/src/svg/index.ts"
    text = path.read_text(encoding="utf-8")
    for line in (
        "const SvgAntdvLogoIcon = createIconifyIcon('svg:antdv-logo');\n",
        "const SvgTDesignIcon = createIconifyIcon('svg:tdesign-logo');\n",
        "const SvgAntdvNextLogoIcon = createIconifyIcon('svg:antdv-next-logo');\n",
        "  SvgAntdvLogoIcon,\n",
        "  SvgAntdvNextLogoIcon,\n",
        "  SvgTDesignIcon,\n",
    ):
        text = text.replace(line, "")
    write_text(path, text)
    log("updated svg icon exports")


def remove_lockfile(target: Path) -> None:
    path = target / "pnpm-lock.yaml"
    if path.exists():
        path.unlink()
        log("removed stale pnpm-lock.yaml")


def run_pnpm_install(target: Path, lockfile_only: bool) -> None:
    command = ["pnpm", "install"]
    if lockfile_only:
        command.append("--lockfile-only")
    log(f"run: {' '.join(command)}")
    subprocess.run(command, cwd=target, check=True)


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Generate vue-vben-admin-thin with only the Element Plus app."
    )
    parser.add_argument(
        "--target",
        type=Path,
        default=DEFAULT_TARGET,
        help=f"target directory, default: {DEFAULT_TARGET}",
    )
    parser.add_argument(
        "--force",
        action="store_true",
        help="overwrite target directory if it already exists",
    )
    parser.add_argument(
        "--install",
        action="store_true",
        help="run pnpm install in the generated project",
    )
    parser.add_argument(
        "--lockfile-only",
        action="store_true",
        help="with --install, only generate pnpm-lock.yaml",
    )
    return parser.parse_args()


def main() -> int:
    args = parse_args()
    target = args.target.resolve()

    ensure_safe_target(target, args.force)
    copy_source(target)
    remove_paths(target)
    update_root_package(target)
    update_workspace(target)
    update_styles_package(target)
    update_turbo(target)
    update_code_workspace(target)
    update_launch_json(target)
    update_vben_route(target)
    update_demo_locales(target)
    update_shared_constants(target)
    update_loading_template(target)
    update_form_comments(target)
    update_backend_mock_data(target)
    update_svg_exports(target)
    remove_lockfile(target)

    if args.install:
        run_pnpm_install(target, args.lockfile_only)

    log(f"done: {target}")
    if not args.install:
        log("next: cd target && pnpm install")
    return 0


if __name__ == "__main__":
    sys.exit(main())
