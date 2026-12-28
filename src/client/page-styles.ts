/**
 * Scoped layout and narrow-panel styles for the System One settings page.
 *
 * Native SegmentedTabs keeps one equal-width row and an indicator that assumes
 * that geometry. The page root is a named inline-size container so a narrow
 * Plugins panel inside a wide viewport still gets the wrapping tabs, 44px
 * targets and visible selected state. The Plugins row slot already supplies
 * the wide page inset, so the inner wrapper adds only the narrow horizontal
 * inset and vertical clearance.
 *
 * Verified against DSH 0.3.0-rc.1 SegmentedTabs: [role="tablist"],
 * [role="tab"] and a span[aria-hidden="true"] indicator. Re-check after a DSH
 * upgrade.
 */
export const PAGE_STYLES = `
[data-systemone-page] {
  container: systemone-page / inline-size;
  width: 100%;
  min-width: 0;
  box-sizing: border-box;
}

[data-systemone-page] [data-systemone-content] {
  padding: 14px 0 24px;
  min-width: 0;
}

[data-systemone-page] [data-systemone-tabs] {
  min-width: 0;
}

[data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"] {
  min-width: 0;
  height: auto;
  min-height: 34px;
  white-space: normal;
  overflow-wrap: anywhere;
}

[data-systemone-page] [data-systemone-tabs] > [role="tablist"]:where([data-size="sm"]) > [role="tab"] {
  min-height: 30px;
}

@container systemone-page (max-width: 640px) {
  [data-systemone-page] [data-systemone-content] {
    padding: 14px 12px 32px;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] {
    gap: 4px;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"]:has(> [role="tab"]:nth-of-type(3)) {
    grid-template-columns: repeat(2, minmax(0, 1fr)) !important;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"]:has(> [role="tab"]:nth-of-type(5)) {
    grid-template-columns: repeat(3, minmax(0, 1fr)) !important;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > span[aria-hidden="true"] {
    display: none;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"] {
    box-sizing: border-box;
    width: auto;
    min-width: 0;
    height: auto;
    min-height: 44px;
    padding: 8px 10px;
    justify-content: center;
    white-space: normal;
    overflow-wrap: anywhere;
    line-height: 18px;
    font-size: 13px;
    text-align: center;
  }

  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"][aria-selected="true"] {
    background: var(--dsw-alias-bg-layer-3);
    border: 0.5px solid var(--dsw-alias-border-l3);
  }
}

@media (pointer: coarse) {
  [data-systemone-page] [data-systemone-tabs] > [role="tablist"] > [role="tab"] {
    box-sizing: border-box;
    height: auto;
    min-height: 44px;
    padding: 8px 10px;
  }
}
`;
