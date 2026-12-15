import React from 'react';
import clsx from 'clsx';
import {ThemeClassNames, useThemeConfig} from '@docusaurus/theme-common';
import {splitNavbarItems, useNavbarMobileSidebar} from '@docusaurus/theme-common/internal';
import NavbarColorModeToggle from '@theme/Navbar/ColorModeToggle';
import NavbarLogo from '@theme/Navbar/Logo';
import NavbarMobileSidebarToggle from '@theme/Navbar/MobileSidebar/Toggle';
import NavbarItem from '@theme/NavbarItem';

function NavbarItems({items}) {
  return items.map((item, index) => <NavbarItem key={index} {...item} />);
}

export default function NavbarContent() {
  const {navbar} = useThemeConfig();
  const mobileSidebar = useNavbarMobileSidebar();
  const [left, right] = splitNavbarItems(navbar.items);
  const {containerLeft, containerRight} = ThemeClassNames.layout.navbar;

  return (
    <div className="navbar__inner">
      <div className={clsx(containerLeft, 'navbar__items')}>
        {!mobileSidebar.disabled && <NavbarMobileSidebarToggle />}
        <NavbarLogo />
        <NavbarItems items={left} />
      </div>
      <div className={clsx(containerRight, 'navbar__items navbar__items--right')}>
        <NavbarColorModeToggle className="navbar__item padding--none" />
        <NavbarItems items={right} />
      </div>
    </div>
  );
}
