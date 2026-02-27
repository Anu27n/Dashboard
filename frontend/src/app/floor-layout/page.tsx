'use client';

import { useState, useRef, useCallback, useEffect } from 'react';
import toast from 'react-hot-toast';
import {
  Move, Save, Plus, Trash2, RotateCcw, Grid3X3,
  Square, Circle, RectangleHorizontal, X, Edit3,
  ZoomIn, ZoomOut, Lock, Unlock, Copy,
  ChevronLeft, ChevronRight, Settings,
} from 'lucide-react';
import { cn, formatCurrency } from '@/lib/utils';

type TableShape = 'square' | 'round' | 'rectangle';
type TableStatus = 'available' | 'occupied' | 'reserved' | 'dirty';

interface FloorTable {
  id: string;
  name: string;
  seats: number;
  shape: TableShape;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  status: TableStatus;
  orderId?: string;
  guestCount?: number;
  amount?: number;
}

interface Floor {
  id: string;
  name: string;
  tables: FloorTable[];
}

const INITIAL_FLOORS: Floor[] = [
  {
    id: 'f1',
    name: 'Ground Floor',
    tables: [
      { id: 'gt1', name: 'T1', seats: 4, shape: 'square', x: 60, y: 60, width: 80, height: 80, rotation: 0, status: 'available' },
      { id: 'gt2', name: 'T2', seats: 4, shape: 'square', x: 180, y: 60, width: 80, height: 80, rotation: 0, status: 'occupied', orderId: 'ORD-1001', guestCount: 3, amount: 1250 },
      { id: 'gt3', name: 'T3', seats: 6, shape: 'rectangle', x: 320, y: 60, width: 120, height: 80, rotation: 0, status: 'occupied', orderId: 'ORD-1002', guestCount: 5, amount: 3400 },
      { id: 'gt4', name: 'T4', seats: 2, shape: 'round', x: 80, y: 200, width: 70, height: 70, rotation: 0, status: 'reserved' },
      { id: 'gt5', name: 'T5', seats: 2, shape: 'round', x: 200, y: 200, width: 70, height: 70, rotation: 0, status: 'available' },
      { id: 'gt6', name: 'T6', seats: 8, shape: 'rectangle', x: 340, y: 200, width: 140, height: 90, rotation: 0, status: 'dirty' },
      { id: 'gt7', name: 'T7', seats: 4, shape: 'square', x: 60, y: 340, width: 80, height: 80, rotation: 0, status: 'available' },
      { id: 'gt8', name: 'T8', seats: 4, shape: 'square', x: 180, y: 340, width: 80, height: 80, rotation: 0, status: 'available' },
    ],
  },
  {
    id: 'f2',
    name: 'First Floor',
    tables: [
      { id: 'ft1', name: 'VIP-1', seats: 6, shape: 'round', x: 100, y: 100, width: 100, height: 100, rotation: 0, status: 'available' },
      { id: 'ft2', name: 'VIP-2', seats: 8, shape: 'rectangle', x: 280, y: 80, width: 160, height: 100, rotation: 0, status: 'occupied', orderId: 'ORD-1003', guestCount: 7, amount: 5600 },
      { id: 'ft3', name: 'F1', seats: 4, shape: 'square', x: 100, y: 260, width: 80, height: 80, rotation: 0, status: 'available' },
      { id: 'ft4', name: 'F2', seats: 4, shape: 'square', x: 240, y: 260, width: 80, height: 80, rotation: 0, status: 'reserved' },
    ],
  },
  {
    id: 'f3',
    name: 'Rooftop',
    tables: [
      { id: 'rt1', name: 'R1', seats: 4, shape: 'round', x: 100, y: 100, width: 80, height: 80, rotation: 0, status: 'available' },
      { id: 'rt2', name: 'R2', seats: 4, shape: 'round', x: 250, y: 100, width: 80, height: 80, rotation: 0, status: 'available' },
      { id: 'rt3', name: 'R3', seats: 6, shape: 'rectangle', x: 150, y: 250, width: 120, height: 80, rotation: 0, status: 'available' },
    ],
  },
];

const statusColors: Record<TableStatus, { bg: string; border: string; text: string; label: string }> = {
  available: { bg: 'bg-green-50', border: 'border-green-300', text: 'text-green-700', label: 'Available' },
  occupied: { bg: 'bg-red-50', border: 'border-red-300', text: 'text-red-700', label: 'Occupied' },
  reserved: { bg: 'bg-amber-50', border: 'border-amber-300', text: 'text-amber-700', label: 'Reserved' },
  dirty: { bg: 'bg-surface-100', border: 'border-surface-300', text: 'text-surface-600', label: 'Dirty' },
};

let tableCounter = 100;

export default function FloorLayoutPage() {
  const [floors, setFloors] = useState<Floor[]>(INITIAL_FLOORS);
  const [activeFloorId, setActiveFloorId] = useState('f1');
  const [editMode, setEditMode] = useState(false);
  const [selectedTable, setSelectedTable] = useState<string | null>(null);
  const [dragState, setDragState] = useState<{ tableId: string; offsetX: number; offsetY: number } | null>(null);
  const [zoom, setZoom] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const canvasRef = useRef<HTMLDivElement>(null);

  const activeFloor = floors.find((f) => f.id === activeFloorId) || floors[0];

  // stats
  const totalTables = activeFloor.tables.length;
  const occupiedCount = activeFloor.tables.filter((t) => t.status === 'occupied').length;
  const availableCount = activeFloor.tables.filter((t) => t.status === 'available').length;
  const reservedCount = activeFloor.tables.filter((t) => t.status === 'reserved').length;

  // Drag handlers
  const handleMouseDown = useCallback((e: React.MouseEvent, table: FloorTable) => {
    if (!editMode) {
      setSelectedTable(table.id);
      return;
    }
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const offsetX = (e.clientX - rect.left) / zoom - table.x;
    const offsetY = (e.clientY - rect.top) / zoom - table.y;
    setDragState({ tableId: table.id, offsetX, offsetY });
    setSelectedTable(table.id);
  }, [editMode, zoom]);

  const handleMouseMove = useCallback((e: React.MouseEvent) => {
    if (!dragState || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    let newX = (e.clientX - rect.left) / zoom - dragState.offsetX;
    let newY = (e.clientY - rect.top) / zoom - dragState.offsetY;
    // Snap to grid (20px)
    if (showGrid) {
      newX = Math.round(newX / 20) * 20;
      newY = Math.round(newY / 20) * 20;
    }
    newX = Math.max(0, newX);
    newY = Math.max(0, newY);
    setFloors((prev) =>
      prev.map((f) =>
        f.id === activeFloorId
          ? { ...f, tables: f.tables.map((t) => (t.id === dragState.tableId ? { ...t, x: newX, y: newY } : t)) }
          : f
      )
    );
  }, [dragState, activeFloorId, zoom, showGrid]);

  const handleMouseUp = useCallback(() => {
    setDragState(null);
  }, []);

  // Touch handlers
  const handleTouchStart = useCallback((e: React.TouchEvent, table: FloorTable) => {
    if (!editMode) {
      setSelectedTable(table.id);
      return;
    }
    const touch = e.touches[0];
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect) return;
    const offsetX = (touch.clientX - rect.left) / zoom - table.x;
    const offsetY = (touch.clientY - rect.top) / zoom - table.y;
    setDragState({ tableId: table.id, offsetX, offsetY });
    setSelectedTable(table.id);
  }, [editMode, zoom]);

  const handleTouchMove = useCallback((e: React.TouchEvent) => {
    if (!dragState || !canvasRef.current) return;
    e.preventDefault();
    const touch = e.touches[0];
    const rect = canvasRef.current.getBoundingClientRect();
    let newX = (touch.clientX - rect.left) / zoom - dragState.offsetX;
    let newY = (touch.clientY - rect.top) / zoom - dragState.offsetY;
    if (showGrid) {
      newX = Math.round(newX / 20) * 20;
      newY = Math.round(newY / 20) * 20;
    }
    newX = Math.max(0, newX);
    newY = Math.max(0, newY);
    setFloors((prev) =>
      prev.map((f) =>
        f.id === activeFloorId
          ? { ...f, tables: f.tables.map((t) => (t.id === dragState.tableId ? { ...t, x: newX, y: newY } : t)) }
          : f
      )
    );
  }, [dragState, activeFloorId, zoom, showGrid]);

  // Add Table
  const addTable = (shape: TableShape, seats: number, name: string) => {
    tableCounter++;
    const newTable: FloorTable = {
      id: `new-${tableCounter}`,
      name: name || `T${tableCounter}`,
      seats,
      shape,
      x: 100,
      y: 100,
      width: shape === 'rectangle' ? 120 : shape === 'round' ? 80 : 80,
      height: shape === 'rectangle' ? 80 : shape === 'round' ? 80 : 80,
      rotation: 0,
      status: 'available',
    };
    setFloors((prev) =>
      prev.map((f) => (f.id === activeFloorId ? { ...f, tables: [...f.tables, newTable] } : f))
    );
    toast.success(`Table "${newTable.name}" added`);
    setShowAddModal(false);
  };

  // Delete Table
  const deleteTable = (tableId: string) => {
    setFloors((prev) =>
      prev.map((f) => (f.id === activeFloorId ? { ...f, tables: f.tables.filter((t) => t.id !== tableId) } : f))
    );
    setSelectedTable(null);
    toast.success('Table removed');
  };

  // Duplicate Table
  const duplicateTable = (table: FloorTable) => {
    tableCounter++;
    const dup: FloorTable = { ...table, id: `dup-${tableCounter}`, name: `${table.name}-copy`, x: table.x + 40, y: table.y + 40 };
    setFloors((prev) =>
      prev.map((f) => (f.id === activeFloorId ? { ...f, tables: [...f.tables, dup] } : f))
    );
    toast.success('Table duplicated');
  };

  // Update table status
  const updateStatus = (tableId: string, status: TableStatus) => {
    setFloors((prev) =>
      prev.map((f) =>
        f.id === activeFloorId
          ? { ...f, tables: f.tables.map((t) => (t.id === tableId ? { ...t, status, ...(status === 'available' ? { orderId: undefined, guestCount: undefined, amount: undefined } : {}) } : t)) }
          : f
      )
    );
    toast.success(`Table marked as ${status}`);
  };

  const selectedTableData = activeFloor.tables.find((t) => t.id === selectedTable);

  // Add-table modal state
  const [newTableName, setNewTableName] = useState('');
  const [newTableSeats, setNewTableSeats] = useState(4);
  const [newTableShape, setNewTableShape] = useState<TableShape>('square');

  return (
    <div className="min-h-screen bg-surface-50 flex flex-col">
      {/* Header */}
      <header className="bg-white border-b border-surface-200 px-4 py-3 sticky top-0 z-10">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="font-bold text-lg flex items-center gap-2">
              <Grid3X3 size={20} className="text-primary-600" />
              Floor Layout
            </h1>
            <p className="text-[10px] text-surface-400">
              {totalTables} tables • {availableCount} free • {occupiedCount} occupied • {reservedCount} reserved
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setEditMode(!editMode)}
              className={cn('px-3 py-1.5 rounded-lg text-xs font-medium', editMode ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-600')}
            >
              {editMode ? <><Unlock size={12} className="inline mr-1" />Editing</> : <><Lock size={12} className="inline mr-1" />View</>}
            </button>
            {editMode && (
              <button onClick={() => setShowAddModal(true)} className="btn-primary text-xs py-1.5 px-3">
                <Plus size={14} className="mr-1" /> Add
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Floor Tabs */}
      <div className="bg-white border-b border-surface-100 px-4 py-2 flex gap-2 overflow-x-auto scrollbar-hide">
        {floors.map((f) => (
          <button
            key={f.id}
            onClick={() => { setActiveFloorId(f.id); setSelectedTable(null); }}
            className={cn(
              'px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap',
              activeFloorId === f.id ? 'bg-primary-600 text-white' : 'bg-surface-100 text-surface-600'
            )}
          >
            {f.name} ({f.tables.length})
          </button>
        ))}
      </div>

      <div className="flex-1 flex">
        {/* Canvas */}
        <div className="flex-1 relative overflow-auto">
          {/* Zoom Controls */}
          <div className="absolute top-3 right-3 z-10 flex gap-1">
            <button onClick={() => setZoom((z) => Math.min(z + 0.1, 2))} className="w-8 h-8 bg-white rounded-lg border border-surface-200 flex items-center justify-center text-surface-600 shadow-sm">
              <ZoomIn size={14} />
            </button>
            <button onClick={() => setZoom((z) => Math.max(z - 0.1, 0.5))} className="w-8 h-8 bg-white rounded-lg border border-surface-200 flex items-center justify-center text-surface-600 shadow-sm">
              <ZoomOut size={14} />
            </button>
            <button onClick={() => setShowGrid(!showGrid)} className={cn('w-8 h-8 rounded-lg border flex items-center justify-center shadow-sm', showGrid ? 'bg-primary-50 border-primary-300 text-primary-600' : 'bg-white border-surface-200 text-surface-400')}>
              <Grid3X3 size={14} />
            </button>
          </div>

          <div
            ref={canvasRef}
            className={cn(
              'relative min-h-[500px] min-w-[600px]',
              editMode ? 'cursor-crosshair' : 'cursor-default',
              showGrid && 'bg-[length:20px_20px] bg-[image:linear-gradient(to_right,rgba(0,0,0,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.03)_1px,transparent_1px)]'
            )}
            style={{ transform: `scale(${zoom})`, transformOrigin: 'top left' }}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleMouseUp}
            onClick={() => { if (!dragState) setSelectedTable(null); }}
          >
            {activeFloor.tables.map((table) => {
              const sc = statusColors[table.status];
              const isSelected = selectedTable === table.id;
              const isDragging = dragState?.tableId === table.id;
              return (
                <div
                  key={table.id}
                  className={cn(
                    'absolute border-2 flex flex-col items-center justify-center gap-0.5 select-none transition-shadow',
                    sc.bg, sc.border,
                    table.shape === 'round' ? 'rounded-full' : 'rounded-xl',
                    isSelected && 'ring-2 ring-primary-500 ring-offset-2',
                    isDragging && 'shadow-xl opacity-90 z-50',
                    editMode ? 'cursor-move' : 'cursor-pointer',
                    'hover:shadow-md'
                  )}
                  style={{
                    left: table.x,
                    top: table.y,
                    width: table.width,
                    height: table.height,
                    transform: table.rotation ? `rotate(${table.rotation}deg)` : undefined,
                  }}
                  onMouseDown={(e) => { e.stopPropagation(); handleMouseDown(e, table); }}
                  onTouchStart={(e) => { e.stopPropagation(); handleTouchStart(e, table); }}
                >
                  <span className={cn('text-xs font-bold', sc.text)}>{table.name}</span>
                  <span className="text-[9px] text-surface-400">{table.seats} seats</span>
                  {table.status === 'occupied' && table.amount && (
                    <span className="text-[9px] font-medium text-red-600">{formatCurrency(table.amount)}</span>
                  )}
                  {editMode && isSelected && (
                    <div className="absolute -top-2 -right-2 w-4 h-4 bg-primary-500 rounded-full flex items-center justify-center">
                      <Move size={8} className="text-white" />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Selected Table Detail Panel */}
        {selectedTableData && !editMode && (
          <div className="w-72 bg-white border-l border-surface-200 p-4 space-y-4 shrink-0 hidden sm:block">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-lg">{selectedTableData.name}</h3>
              <button onClick={() => setSelectedTable(null)}><X size={16} className="text-surface-400" /></button>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="text-surface-500">Status</span>
                <span className={cn('badge', statusColors[selectedTableData.status].bg, statusColors[selectedTableData.status].text)}>
                  {statusColors[selectedTableData.status].label}
                </span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-surface-500">Shape</span>
                <span className="capitalize">{selectedTableData.shape}</span>
              </div>
              <div className="flex items-center justify-between text-sm">
                <span className="text-surface-500">Seats</span>
                <span>{selectedTableData.seats}</span>
              </div>
              {selectedTableData.orderId && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-surface-500">Order</span>
                  <span className="font-mono text-xs">{selectedTableData.orderId}</span>
                </div>
              )}
              {selectedTableData.guestCount && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-surface-500">Guests</span>
                  <span>{selectedTableData.guestCount}</span>
                </div>
              )}
              {selectedTableData.amount && (
                <div className="flex items-center justify-between text-sm">
                  <span className="text-surface-500">Amount</span>
                  <span className="font-bold text-red-600">{formatCurrency(selectedTableData.amount)}</span>
                </div>
              )}
            </div>

            <div className="border-t border-surface-100 pt-3 space-y-2">
              <p className="text-xs font-medium text-surface-500 uppercase">Quick Actions</p>
              <div className="grid grid-cols-2 gap-2">
                {selectedTableData.status !== 'available' && (
                  <button onClick={() => updateStatus(selectedTableData.id, 'available')} className="btn-outline text-xs py-2">Mark Free</button>
                )}
                {selectedTableData.status === 'available' && (
                  <button onClick={() => updateStatus(selectedTableData.id, 'occupied')} className="btn-outline text-xs py-2">Seat Guests</button>
                )}
                {selectedTableData.status === 'available' && (
                  <button onClick={() => updateStatus(selectedTableData.id, 'reserved')} className="btn-outline text-xs py-2">Reserve</button>
                )}
                {selectedTableData.status === 'occupied' && (
                  <button onClick={() => updateStatus(selectedTableData.id, 'dirty')} className="btn-outline text-xs py-2">Mark Dirty</button>
                )}
                {selectedTableData.status === 'dirty' && (
                  <button onClick={() => updateStatus(selectedTableData.id, 'available')} className="btn-outline text-xs py-2">Mark Clean</button>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Edit Mode: Selected Table Options */}
        {selectedTableData && editMode && (
          <div className="w-72 bg-white border-l border-surface-200 p-4 space-y-4 shrink-0 hidden sm:block">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-sm">Edit: {selectedTableData.name}</h3>
              <button onClick={() => setSelectedTable(null)}><X size={16} className="text-surface-400" /></button>
            </div>

            <div className="space-y-3">
              <div>
                <label className="text-xs font-medium mb-1 block">Table Name</label>
                <input
                  type="text"
                  value={selectedTableData.name}
                  onChange={(e) => setFloors((prev) => prev.map((f) => f.id === activeFloorId ? { ...f, tables: f.tables.map((t) => t.id === selectedTableData.id ? { ...t, name: e.target.value } : t) } : f))}
                  className="input text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Seats</label>
                <input
                  type="number"
                  min={1}
                  max={20}
                  value={selectedTableData.seats}
                  onChange={(e) => setFloors((prev) => prev.map((f) => f.id === activeFloorId ? { ...f, tables: f.tables.map((t) => t.id === selectedTableData.id ? { ...t, seats: parseInt(e.target.value) || 1 } : t) } : f))}
                  className="input text-sm"
                />
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Width</label>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={selectedTableData.width}
                  onChange={(e) => setFloors((prev) => prev.map((f) => f.id === activeFloorId ? { ...f, tables: f.tables.map((t) => t.id === selectedTableData.id ? { ...t, width: parseInt(e.target.value) } : t) } : f))}
                  className="w-full"
                />
                <span className="text-[10px] text-surface-400">{selectedTableData.width}px</span>
              </div>
              <div>
                <label className="text-xs font-medium mb-1 block">Height</label>
                <input
                  type="range"
                  min={50}
                  max={200}
                  value={selectedTableData.height}
                  onChange={(e) => setFloors((prev) => prev.map((f) => f.id === activeFloorId ? { ...f, tables: f.tables.map((t) => t.id === selectedTableData.id ? { ...t, height: parseInt(e.target.value) } : t) } : f))}
                  className="w-full"
                />
                <span className="text-[10px] text-surface-400">{selectedTableData.height}px</span>
              </div>
            </div>

            <div className="flex gap-2">
              <button onClick={() => duplicateTable(selectedTableData)} className="btn-outline text-xs py-2 flex-1">
                <Copy size={12} className="mr-1" /> Duplicate
              </button>
              <button onClick={() => deleteTable(selectedTableData.id)} className="btn-outline text-xs py-2 flex-1 text-danger border-red-200 hover:bg-red-50">
                <Trash2 size={12} className="mr-1" /> Delete
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Status Legend Bar */}
      <div className="bg-white border-t border-surface-200 px-4 py-2 flex items-center justify-center gap-4 text-xs">
        {Object.entries(statusColors).map(([key, val]) => (
          <div key={key} className="flex items-center gap-1.5">
            <div className={cn('w-3 h-3 rounded border', val.bg, val.border)} />
            <span className="text-surface-500">{val.label}</span>
            <span className="font-medium">
              ({activeFloor.tables.filter((t) => t.status === key).length})
            </span>
          </div>
        ))}
      </div>

      {/* Add Table Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl w-full max-w-sm p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-base">Add Table</h3>
              <button onClick={() => setShowAddModal(false)}><X size={18} className="text-surface-400" /></button>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Table Name</label>
              <input
                type="text"
                value={newTableName}
                onChange={(e) => setNewTableName(e.target.value)}
                placeholder="e.g. T9, VIP-3"
                className="input"
              />
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Seats</label>
              <div className="flex gap-2">
                {[2, 4, 6, 8, 10].map((s) => (
                  <button
                    key={s}
                    onClick={() => setNewTableSeats(s)}
                    className={cn('flex-1 py-2 rounded-lg text-sm font-medium border', newTableSeats === s ? 'bg-primary-600 text-white border-primary-600' : 'border-surface-200')}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium mb-1 block">Shape</label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { val: 'square' as TableShape, icon: Square, label: 'Square' },
                  { val: 'round' as TableShape, icon: Circle, label: 'Round' },
                  { val: 'rectangle' as TableShape, icon: RectangleHorizontal, label: 'Rectangle' },
                ].map(({ val, icon: Icon, label }) => (
                  <button
                    key={val}
                    onClick={() => setNewTableShape(val)}
                    className={cn('flex flex-col items-center gap-1 py-3 rounded-xl border', newTableShape === val ? 'bg-primary-50 border-primary-300 text-primary-700' : 'border-surface-200')}
                  >
                    <Icon size={20} />
                    <span className="text-[10px]">{label}</span>
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={() => addTable(newTableShape, newTableSeats, newTableName)}
              className="btn-primary w-full py-2.5"
            >
              <Plus size={16} className="mr-1" /> Add Table
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
