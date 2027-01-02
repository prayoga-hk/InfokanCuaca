import { useEffect, useRef } from "react";

const CLIENT_ID: string = import.meta.env.VITE_GOOGLE_CLIENT_ID ?? "";

interface GoogleIdentity {
  initialize: (config: {
    client_id: string;
    callback: (response: { credential?: string }) => void;
  }) => void;
  renderButton: (
    parent: HTMLElement,
    options: Record<string, string>,
  ) => void;
}

function getGoogleIdentity(): GoogleIdentity | undefined {
  return (
    window as unknown as {
      google?: { accounts?: { id?: GoogleIdentity } };
    }
  ).google?.accounts?.id;
}

export function GoogleSignInButton({
  onCredential,
}: {
  onCredential: (credential: string) => void;
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const callbackRef = useRef(onCredential);

  useEffect(() => {
    callbackRef.current = onCredential;
  }, [onCredential]);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;
    let timer: number | undefined;

    const render = () => {
      const id = getGoogleIdentity();
      const container = containerRef.current;
      if (!id) {
        timer = window.setTimeout(render, 150);
        return;
      }
      if (cancelled || !container) return;
      id.initialize({
        client_id: CLIENT_ID,
        callback: (response) => {
          if (response.credential) callbackRef.current(response.credential);
        },
      });
      id.renderButton(container, {
        type: "standard",
        theme: "outline",
        size: "large",
        text: "signin_with",
        shape: "pill",
      });
    };

    render();
    return () => {
      cancelled = true;
      if (timer) window.clearTimeout(timer);
    };
  }, []);

  if (!CLIENT_ID) return null;
  return <div ref={containerRef} />;
}
