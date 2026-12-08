declare module 'shepherd.js' {
  namespace Shepherd {
    interface StepOptionsButton {
      action?: () => void;
      classes?: string;
      text?: string;
      disabled?: boolean;
    }

    interface StepOptions {
      id?: string;
      title?: string;
      text?: string;
      attachTo?: { element: string | HTMLElement; on?: string };
      buttons?: StepOptionsButton[];
      when?: Record<string, (() => void) | undefined>;
      [key: string]: unknown;
    }

    interface TourOptions {
      useModalOverlay?: boolean;
      defaultStepOptions?: StepOptions;
      [key: string]: unknown;
    }

    class Tour {
      constructor(options?: TourOptions);
      addStep(options: StepOptions): this;
      start(): void;
      complete(): void;
      next(): void;
      back(): void;
      cancel(): void;
      isActive(): boolean;
    }

    namespace Step {
      type StepOptionsButton = Shepherd.StepOptionsButton;
    }
  }

  export default Shepherd;
}