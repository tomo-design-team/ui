// Use the same release rules for untrusted activity and for the complete public build.
export function isPublicText(text) {
  // Escape/escapeKey and landscape are not references to the previous format.
  return !/cape|git\.sysop|bigo\.inner|bigo-agent-oss|\/Users\/|tomo-ui\.dev|\/fs\/p\/tomo|\b127\.0\.0\.1:\d+/i.test(
    text.replace(/escape|landscape/gi, ''))
}
