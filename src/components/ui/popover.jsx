import * as React from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/lib/utils';

const PopoverContext = React.createContext({
  open: false,
  setOpen: () => {},
  triggerRef: { current: null },
  contentRef: { current: null },
});

export function Popover({ open: controlledOpen, onOpenChange, children }) {
  const [internalOpen, setInternalOpen] = React.useState(false);
  const open = controlledOpen !== undefined ? controlledOpen : internalOpen;
  const setOpen = onOpenChange || setInternalOpen;
  const triggerRef = React.useRef(null);
  const contentRef = React.useRef(null);

  React.useEffect(() => {
    if (!open) return undefined;
    const handlePointerDown = (e) => {
      const inTrigger = triggerRef.current && triggerRef.current.contains(e.target);
      const inContent = contentRef.current && contentRef.current.contains(e.target);
      if (!inTrigger && !inContent) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, setOpen]);

  return (
    <PopoverContext.Provider value={{ open, setOpen, triggerRef, contentRef }}>
      <div className="relative">{children}</div>
    </PopoverContext.Provider>
  );
}

export function PopoverTrigger({ asChild, children }) {
  const { open, setOpen, triggerRef } = React.useContext(PopoverContext);
  if (asChild && React.isValidElement(children)) {
    return React.cloneElement(children, {
      ref: triggerRef,
      onClick: (e) => {
        children.props.onClick?.(e);
        setOpen(!open);
      },
      'aria-expanded': open,
    });
  }
  return (
    <button ref={triggerRef} type="button" onClick={() => setOpen(!open)} aria-expanded={open}>
      {children}
    </button>
  );
}

export function PopoverContent({ className, align = 'start', children }) {
  const { open, triggerRef, contentRef } = React.useContext(PopoverContext);
  const [coords, setCoords] = React.useState(null);

  React.useLayoutEffect(() => {
    if (!open || !triggerRef.current) return undefined;

    const updatePosition = () => {
      const rect = triggerRef.current.getBoundingClientRect();
      const estimatedHeight = 320;
      const spaceBelow = window.innerHeight - rect.bottom;
      const openUpward = spaceBelow < estimatedHeight && rect.top > estimatedHeight;

      setCoords({
        top: openUpward ? rect.top - 6 : rect.bottom + 6,
        left: align === 'end' ? rect.right : rect.left,
        width: rect.width,
        openUpward,
      });
    };

    updatePosition();
    window.addEventListener('scroll', updatePosition, true);
    window.addEventListener('resize', updatePosition);
    return () => {
      window.removeEventListener('scroll', updatePosition, true);
      window.removeEventListener('resize', updatePosition);
    };
  }, [open, align, triggerRef]);

  if (!open || !coords || typeof document === 'undefined') return null;

  const style = {
    position: 'fixed',
    top: coords.top,
    left: coords.left,
    minWidth: coords.width,
    transform: `${align === 'end' ? 'translateX(-100%) ' : ''}${coords.openUpward ? 'translateY(-100%)' : ''}`.trim() || undefined,
  };

  return createPortal(
    <div
      ref={contentRef}
      style={style}
      className={cn(
        'z-[100] rounded-xl border border-slate-200 dark:border-white/15 bg-white dark:bg-[#1C1E22] text-slate-900 dark:text-slate-100 shadow-xl outline-none',
        className
      )}
    >
      {children}
    </div>,
    document.body
  );
}
