/**
 * Variable types and interfaces for the Variables module
 * Module 7: HU-028 to HU-031
 */

export type VariableType = 'text' | 'number' | 'date' | 'color';
export type VariableScope = 'local' | 'global'; // HU-101: Variable scope

export interface Variable {
  id: string;
  name: string; // unique, alphanumeric, no spaces (e.g., "nombre_cliente")
  value: string | number;
  type: VariableType;
  scope?: VariableScope; // HU-101: Scope (local by default for backward compatibility)
  description?: string;
  category?: string;
  createdAt: number;
  updatedAt: number;
  history: VariableHistoryEntry[];
}

export interface VariableHistoryEntry {
  value: string | number;
  timestamp: number;
}

export interface VariableCategory {
  id: string;
  name: string;
  icon?: string;
}

export interface VariableUsage {
  variableId: string;
  count: number;
  positions: { from: number; to: number }[];
}

export interface VariableExport {
  version: string;
  exportedAt: number;
  variables: Variable[];
}

export const DEFAULT_CATEGORIES: VariableCategory[] = [
  { id: 'general', name: 'GENERALES', icon: '📌' },
  { id: 'financial', name: 'FINANCIEROS', icon: '💰' },
  { id: 'dates', name: 'FECHAS', icon: '📅' },
  { id: 'contacts', name: 'CONTACTOS', icon: '👤' },
];

export const MAX_VARIABLES_PER_DOCUMENT = 100;
export const MAX_HISTORY_ENTRIES = 10;
