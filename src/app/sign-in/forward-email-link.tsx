"use client";

import { useEffect } from "react";

/**
 * Supabase falls back to the first page when it does not know the address a link should
 * open, and strangers are sent from there to this page. The link's pass is still in the
 * address, so hand it to the page that uses it.
 */
export function ForwardEmailLink() {
  useEffect(() => {
    if (/[#&](access_token|error_code)=/.test(location.hash)) {
      location.replace(`/choose-password${location.hash}`);
    }
  }, []);
  return null;
}
