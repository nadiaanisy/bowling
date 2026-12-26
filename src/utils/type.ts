import {
  Dispatch,
  SetStateAction
} from 'react';
import type { LucideIcon } from 'lucide-react';

export type NavigationItem = {
  id: string;
  label: string;
  icon: LucideIcon;
  available?: boolean;
};

export type NavigationGroup = {
  label: string;
  items: NavigationItem[];
};

export type BlockSetupDialogFormValues = Record<string, string | boolean>;

export type BlockSetupDialogField = {
  key: string;
  label: string;
  type?: 'text' | 'number' | 'date' | 'time' | 'select' | 'toggle' | 'check';
  placeholder?: string;
  hint?: string;
  options?: string[];
  required?: boolean;
};

export type BlockSetupDialogGroup = {
  title: string;
  fields: BlockSetupDialogField[];
};

export type LeagueSetupFieldUpdaterOptions = {
  key: string;
  value: string | boolean;
  previewMode: boolean;
  groups: BlockSetupDialogGroup[][];
  setPreviewHasChanges: (changed: boolean) => void;
  setSavedSteps: Dispatch<SetStateAction<number[]>>;
  setTouchedFields: Dispatch<SetStateAction<Record<string, boolean>>>;
  setRejectedInputErrors: Dispatch<SetStateAction<Record<string, string>>>;
  setValues: Dispatch<SetStateAction<Record<string, string | boolean>>>;
};
