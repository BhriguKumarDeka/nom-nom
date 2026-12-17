import React, { useEffect, useRef, useState } from 'react';
import { Upload01Icon } from '@hugeicons/core-free-icons';
import { AppIcon } from '../design-system/AppIcon';
import { WobblyButton } from '../design-system/HandDrawn';
import {
  type ParsedImportListEntry,
  parseJsonListsInput,
} from '../utils/backup';
import { BottomSheet } from './BottomSheet';

interface ImportListSheetProps {
  open: boolean;
  onClose: () => void;
  onImportLists: (lists: ParsedImportListEntry[]) => Promise<void>;
}

export function ImportListSheet({
  open,
  onClose,
  onImportLists,
}: ImportListSheetProps) {
  const [jsonText, setJsonText] = useState('');
  const [fallbackName, setFallbackName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setJsonText('');
      setFallbackName('');
      setError(null);
      setIsImporting(false);
    }
  }, [open]);

  const commitParsed = async (raw: string, listTitleFallback: string) => {
    const result = parseJsonListsInput(raw, listTitleFallback || 'Imported List');
    if (!result.ok) {
      setError(result.error);
      return;
    }

    setIsImporting(true);
    setError(null);
    try {
      await onImportLists(result.lists);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Could not import JSON list.',
      );
    } finally {
      setIsImporting(false);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError(null);
    const derivedName = file.name.replace(/\.json$/i, '').trim() || 'Imported List';
    setFallbackName(derivedName);

    try {
      const text = await file.text();
      setJsonText(text);
      await commitParsed(text, derivedName);
    } catch {
      setError('Could not read the selected JSON file.');
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isImporting) return;
    if (!jsonText.trim()) {
      setError('Choose a .json file or paste JSON list data first.');
      return;
    }
    await commitParsed(jsonText, fallbackName.trim() || 'Imported List');
  };

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title="Import JSON list"
      subtitle="Adds imported lists alongside your existing ones."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <WobblyButton
            tone="neutral"
            onClick={() => fileInputRef.current?.click()}
            disabled={isImporting}
            className="min-h-[44px] w-full px-4 py-2.5 text-sm"
          >
            <AppIcon icon={Upload01Icon} size={17} />
            <span>Choose .json file</span>
          </WobblyButton>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileChange}
            aria-label="Choose JSON list file"
            className="hidden"
          />
        </div>

        <div>
          <label
            htmlFor="import-json-textarea"
            className="mb-1.5 block text-xs font-semibold"
            style={{ color: 'var(--nn-muted)' }}
          >
            Or paste JSON
          </label>
          <textarea
            id="import-json-textarea"
            rows={5}
            value={jsonText}
            onChange={(e) => {
              setJsonText(e.target.value);
              if (error) setError(null);
            }}
            placeholder={'["milk", "eggs", "bread"]\n\nor { "name": "Party", "items": ["chips", "soda"] }'}
            style={{
              borderColor: 'var(--nn-border)',
              backgroundColor: 'var(--nn-bg)',
              color: 'var(--nn-ink)',
            }}
            className="nn-wobbly-input w-full border-2 px-3.5 py-2.5 font-mono text-xs"
          />
        </div>

        {error && (
          <p
            role="alert"
            className="text-xs font-medium"
            style={{ color: 'var(--nn-secondary-ink)' }}
          >
            {error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
          <WobblyButton
            tone="neutral"
            onClick={onClose}
            disabled={isImporting}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            Cancel
          </WobblyButton>
          <WobblyButton
            type="submit"
            tone="primary"
            disabled={isImporting}
            className="min-h-[44px] px-5 py-2.5 text-sm"
          >
            {isImporting ? 'Importing…' : 'Import list'}
          </WobblyButton>
        </div>
      </form>
    </BottomSheet>
  );
}
