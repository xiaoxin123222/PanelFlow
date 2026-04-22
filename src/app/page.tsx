"use client";

import {
  closestCenter,
  DndContext,
  DragEndEvent,
  PointerSensor,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  useSortable,
  horizontalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  ChatBubbleBottomCenterIcon,
  MapIcon,
  MusicalNoteIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import {
  ComponentType,
  CSSProperties,
  HTMLAttributes,
  useMemo,
  useState,
  useSyncExternalStore,
} from "react";

type PanelId = "map" | "music" | "chat";

type PanelConfig = {
  id: PanelId;
  title: string;
  Icon: ComponentType<{ className?: string }>;
};

const PANEL_CONFIG: PanelConfig[] = [
  { id: "map", title: "Map", Icon: MapIcon },
  { id: "music", title: "Music", Icon: MusicalNoteIcon },
  { id: "chat", title: "Chat", Icon: ChatBubbleBottomCenterIcon },
];

function SortablePanel({
  panel,
  onClose,
}: {
  panel: PanelConfig;
  onClose: (id: PanelId) => void;
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({
      id: panel.id,
    });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <PanelShell
      panel={panel}
      onClose={onClose}
      panelRef={setNodeRef}
      style={style}
      isDragging={isDragging}
      dragProps={{
        ...attributes,
        ...listeners,
      }}
    />
  );
}

function StaticPanel({
  panel,
  onClose,
}: {
  panel: PanelConfig;
  onClose: (id: PanelId) => void;
}) {
  return <PanelShell panel={panel} onClose={onClose} />;
}

function PanelShell({
  panel,
  onClose,
  panelRef,
  style,
  isDragging = false,
  dragProps,
}: {
  panel: PanelConfig;
  onClose: (id: PanelId) => void;
  panelRef?: (node: HTMLElement | null) => void;
  style?: CSSProperties;
  isDragging?: boolean;
  dragProps?: HTMLAttributes<HTMLElement>;
}) {
  return (
    <section
      ref={panelRef}
      style={style}
      className={`h-full min-w-[280px] flex-1 bg-white ${
        isDragging ? "z-20 shadow-lg" : ""
      }`}
    >
      <header
        {...dragProps}
        className={`flex h-11 items-center justify-between border-b border-zinc-300 px-4 ${
          dragProps ? "cursor-grab active:cursor-grabbing" : ""
        }`}
      >
        <h2 className="text-sm font-medium text-zinc-800">{panel.title}</h2>
        <button
          type="button"
          onClick={() => onClose(panel.id)}
          className="rounded p-1 text-zinc-500 transition hover:bg-zinc-100 hover:text-zinc-700"
          aria-label={`Close ${panel.title} panel`}
        >
          <XMarkIcon className="h-4 w-4" />
        </button>
      </header>
      <div className="h-[calc(100%-2.75rem)]" />
    </section>
  );
}

export default function Home() {
  const [panelOrder, setPanelOrder] = useState<PanelId[]>(["map", "music", "chat"]);
  const [panelOpen, setPanelOpen] = useState<Record<PanelId, boolean>>({
    map: true,
    music: true,
    chat: true,
  });
  const isMounted = useSyncExternalStore(
    () => () => undefined,
    () => true,
    () => false,
  );

  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: { distance: 6 },
    }),
  );

  const panelById = useMemo(() => {
    return PANEL_CONFIG.reduce<Record<PanelId, PanelConfig>>((acc, item) => {
      acc[item.id] = item;
      return acc;
    }, {} as Record<PanelId, PanelConfig>);
  }, []);

  const visiblePanels = panelOrder.filter((id) => panelOpen[id]);

  const handleDragEnd = ({ active, over }: DragEndEvent) => {
    if (!over || active.id === over.id) return;
    setPanelOrder((current) => {
      const oldIndex = current.indexOf(active.id as PanelId);
      const newIndex = current.indexOf(over.id as PanelId);
      return arrayMove(current, oldIndex, newIndex);
    });
  };

  const togglePanel = (id: PanelId) => {
    setPanelOpen((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <main className="h-screen overflow-hidden bg-zinc-100 text-zinc-900">
      <div className="flex h-full">
        <aside className="w-14 shrink-0 border-r border-zinc-300 bg-white">
          <ul className="flex flex-col py-2">
            {panelOrder.map((id) => {
              const panel = panelById[id];
              const isOpen = panelOpen[id];
              return (
                <li key={id}>
                  <button
                    type="button"
                    onClick={() => togglePanel(id)}
                    className="flex w-full flex-col items-center gap-1 px-2 py-3 transition hover:bg-zinc-100"
                    aria-pressed={isOpen}
                    aria-label={`${isOpen ? "Hide" : "Show"} ${panel.title} panel`}
                  >
                    <panel.Icon
                      className={`h-6 w-6 transition ${
                        isOpen ? "text-zinc-700" : "text-zinc-300"
                      }`}
                    />
                    <span
                      className={`text-xs transition ${
                        isOpen ? "text-zinc-700" : "text-zinc-300"
                      }`}
                    >
                      {panel.title}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        <section className="h-full min-w-0 flex-1 overflow-x-auto">
          {visiblePanels.length === 0 ? (
            <div className="flex h-full items-center justify-center text-sm text-zinc-500">
              All panels are closed
            </div>
          ) : (
            <>
              {isMounted ? (
                <DndContext
                  sensors={sensors}
                  collisionDetection={closestCenter}
                  onDragEnd={handleDragEnd}
                >
                  <SortableContext
                    items={visiblePanels}
                    strategy={horizontalListSortingStrategy}
                  >
                    <div className="flex h-full min-w-max">
                      {visiblePanels.map((id) => (
                        <SortablePanel
                          key={id}
                          panel={panelById[id]}
                          onClose={(panelId) =>
                            setPanelOpen((prev) => ({ ...prev, [panelId]: false }))
                          }
                        />
                      ))}
                    </div>
                  </SortableContext>
                </DndContext>
              ) : (
                <div className="flex h-full min-w-max">
                  {visiblePanels.map((id) => (
                    <StaticPanel
                      key={id}
                      panel={panelById[id]}
                      onClose={(panelId) =>
                        setPanelOpen((prev) => ({ ...prev, [panelId]: false }))
                      }
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </main>
  );
}
