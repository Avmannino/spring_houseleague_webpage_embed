const MESSAGE_TYPE = "VITE_AUTO_HEIGHT";

/* ========================================
   MEASURE ACTUAL PAGE CONTENT
   ======================================== */

function getContentHeight() {
  const root =
    document.getElementById("root");

  if (!root) {
    return 0;
  }

  const page =
    root.firstElementChild;

  const heights = [0];

  /*
    Measure the outermost React
    page container.
  */

  if (page) {
    const rect =
      page.getBoundingClientRect();

    heights.push(
      page.scrollHeight,
      page.offsetHeight,
      rect.height,
      rect.bottom + window.scrollY
    );
  }

  /*
    Also measure the React root.

    Do not use body.scrollHeight
    or documentElement.scrollHeight
    because those measurements can
    include the iframe viewport height.

    That can prevent Wix from
    shrinking the embed correctly.
  */

  const rootRect =
    root.getBoundingClientRect();

  heights.push(
    root.scrollHeight,
    root.offsetHeight,
    rootRect.height,
    rootRect.bottom + window.scrollY
  );

  return Math.ceil(
    Math.max(...heights)
  );
}

/* ========================================
   INITIALIZE WIX AUTO-HEIGHT
   ======================================== */

export function initWixAutoHeight() {
  if (
    typeof window === "undefined" ||
    window.parent === window
  ) {
    return;
  }

  const root =
    document.getElementById("root");

  if (!root) {
    return;
  }

  document.documentElement.classList.add(
    "wix-auto-height"
  );

  let lastHeight = 0;

  let lastViewportWidth =
    window.innerWidth;

  let animationFrame = null;
  let forceNextMeasurement = false;
  let disposed = false;

  const timeoutIds = new Set();

  /* ========================================
     SEND HEIGHT TO WIX
     ======================================== */

  const sendHeight = (force = false) => {
    if (disposed) {
      return;
    }

    if (force === true) {
      forceNextMeasurement = true;
    }

    /*
      Combine multiple resize and
      mutation events into one
      measurement per animation frame.
    */

    if (animationFrame !== null) {
      return;
    }

    animationFrame =
      window.requestAnimationFrame(() => {
        animationFrame = null;

        const shouldForce =
          forceNextMeasurement;

        forceNextMeasurement = false;

        const height =
          getContentHeight();

        if (
          !Number.isFinite(height) ||
          height < 100 ||
          height > 30000
        ) {
          return;
        }

        if (
          !shouldForce &&
          height === lastHeight
        ) {
          return;
        }

        lastHeight = height;

        window.parent.postMessage(
          {
            type: MESSAGE_TYPE,
            height,
            pathname:
              window.location.pathname,
          },
          "*"
        );
      });
  };

  /* ========================================
     ADDITIONAL MEASUREMENTS
     ======================================== */

  const clearMeasurements = () => {
    timeoutIds.forEach((id) => {
      window.clearTimeout(id);
    });

    timeoutIds.clear();
  };

  const scheduleMeasurements = () => {
    if (disposed) {
      return;
    }

    clearMeasurements();

    sendHeight(true);

    [
      50,
      100,
      250,
      500,
      750,
      1000,
      1500,
      2500,
    ].forEach((delay) => {
      const timeoutId =
        window.setTimeout(() => {
          timeoutIds.delete(timeoutId);

          sendHeight(true);
        }, delay);

      timeoutIds.add(timeoutId);
    });
  };

  /* ========================================
     RESIZE OBSERVER
     ======================================== */

  /*
    Automatically detect changes to:

    - Hero section height
    - Responsive carousel sizing
    - Info cards
    - Pricing cards
    - Schedule tables
    - Registration section
    - FAQ accordion expansion
    - FAQ accordion collapse
    - Dynamically loaded content
  */

  const resizeObserver =
    new ResizeObserver(() => {
      sendHeight();
    });

  resizeObserver.observe(root);

  /*
    Observe the outermost React page
    once it becomes available.
  */

  let observedPage = null;

  const observePage = () => {
    const page =
      root.firstElementChild;

    if (page === observedPage) {
      return;
    }

    if (observedPage) {
      resizeObserver.unobserve(
        observedPage
      );
    }

    observedPage = page;

    if (observedPage) {
      resizeObserver.observe(
        observedPage
      );
    }
  };

  observePage();

  /* ========================================
     MUTATION OBSERVER
     ======================================== */

  /*
    Detect React content changes,
    including:

    - Accordion open/close states
    - Conditional content
    - Schedule changes
    - Image loading or replacements
    - Future league standings
    - Future roster updates
  */

  const mutationObserver =
    new MutationObserver(() => {
      observePage();

      sendHeight();
    });

  mutationObserver.observe(root, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,

    attributeFilter: [
      "class",
      "hidden",
      "open",
      "data-state",
      "aria-expanded",
    ],
  });

  /* ========================================
     RESPONSIVE VIEWPORT CHANGES
     ======================================== */

  const handleResize = () => {
    const currentWidth =
      window.innerWidth;

    /*
      Only restart the full measurement
      sequence when the viewport width
      changes.

      A Wix iframe height adjustment
      also triggers a resize event.

      We do not want that adjustment
      to create a continuous resize loop.
    */

    if (
      currentWidth !== lastViewportWidth
    ) {
      lastViewportWidth =
        currentWidth;

      scheduleMeasurements();
    } else {
      sendHeight();
    }
  };

  const handleOrientationChange = () => {
    lastViewportWidth =
      window.innerWidth;

    scheduleMeasurements();
  };

  window.addEventListener(
    "resize",
    handleResize
  );

  window.addEventListener(
    "orientationchange",
    handleOrientationChange
  );

  /* ========================================
     IMAGE AND MEDIA LOADING
     ======================================== */

  /*
    Capture media events even when
    React adds the elements after
    this helper has initialized.

    Includes the Wings Arena logo,
    hero carousel images, program
    icons, and registration QR code.
  */

  const handleMediaLoad = (event) => {
    if (
      event.target instanceof HTMLImageElement ||
      event.target instanceof HTMLVideoElement
    ) {
      sendHeight();
    }
  };

  root.addEventListener(
    "load",
    handleMediaLoad,
    true
  );

  root.addEventListener(
    "error",
    handleMediaLoad,
    true
  );

  root.addEventListener(
    "loadedmetadata",
    handleMediaLoad,
    true
  );

  /* ========================================
     ACCORDION ANIMATIONS
     ======================================== */

  /*
    Radix accordion animations can
    continue changing the content
    height briefly after the user
    opens or closes an FAQ.

    Perform an additional measurement
    when the animation completes.
  */

  const handleAnimationEnd = () => {
    sendHeight();
  };

  root.addEventListener(
    "animationend",
    handleAnimationEnd
  );

  root.addEventListener(
    "transitionend",
    handleAnimationEnd
  );

  /* ========================================
     FONT LOADING
     ======================================== */

  /*
    Preserve all existing fonts.

    Measure again after fonts finish
    loading because changes in text
    wrapping can affect page height.
  */

  const handleFontsLoaded = () => {
    sendHeight(true);
  };

  if (document.fonts) {
    document.fonts.ready
      .then(handleFontsLoaded)
      .catch(() => {});

    document.fonts.addEventListener(
      "loadingdone",
      handleFontsLoaded
    );
  }

  /* ========================================
     WINDOW LOAD
     ======================================== */

  const handleWindowLoad = () => {
    scheduleMeasurements();
  };

  window.addEventListener(
    "load",
    handleWindowLoad
  );

  /* ========================================
     INITIAL MEASUREMENTS
     ======================================== */

  scheduleMeasurements();

  /* ========================================
     CLEANUP
     ======================================== */

  return () => {
    disposed = true;

    resizeObserver.disconnect();
    mutationObserver.disconnect();

    clearMeasurements();

    window.removeEventListener(
      "resize",
      handleResize
    );

    window.removeEventListener(
      "orientationchange",
      handleOrientationChange
    );

    window.removeEventListener(
      "load",
      handleWindowLoad
    );

    root.removeEventListener(
      "load",
      handleMediaLoad,
      true
    );

    root.removeEventListener(
      "error",
      handleMediaLoad,
      true
    );

    root.removeEventListener(
      "loadedmetadata",
      handleMediaLoad,
      true
    );

    root.removeEventListener(
      "animationend",
      handleAnimationEnd
    );

    root.removeEventListener(
      "transitionend",
      handleAnimationEnd
    );

    if (document.fonts) {
      document.fonts.removeEventListener(
        "loadingdone",
        handleFontsLoaded
      );
    }

    if (animationFrame !== null) {
      window.cancelAnimationFrame(
        animationFrame
      );
    }

    document.documentElement.classList.remove(
      "wix-auto-height"
    );
  };
}