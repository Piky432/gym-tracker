import { useRef, useState } from 'react';
import { format } from 'date-fns';
import { Button } from '@/components/ui/Button';
import { Card, CardTitle } from '@/components/ui/Card';
import { ConfirmDialog } from '@/components/ui/Dialog';
import { TextInput } from '@/components/ui/Field';
import { DownloadIcon, TrashIcon, UploadIcon } from '@/components/ui/Icons';
import { useToast } from '@/components/ui/Toast';
import { repos } from '@/data';
import { parseBackup, weightsToCsv, workoutsToCsv } from '@/data/backup';
import type { BackupData } from '@/data/types';
import { downloadText } from '@/utils/download';

const stamp = () => format(new Date(), 'yyyy-MM-dd');

export function DataCard() {
  const { toast, toastView } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const [pendingImport, setPendingImport] = useState<BackupData | null>(null);
  const [resetOpen, setResetOpen] = useState(false);
  const [resetText, setResetText] = useState('');

  async function exportJson() {
    const data = await repos.backup.exportAll();
    downloadText(`gym-tracker-backup-${stamp()}.json`, JSON.stringify(data, null, 2), 'application/json');
    toast('Backup downloaded', 'success');
  }

  async function exportCsv() {
    const data = await repos.backup.exportAll();
    downloadText(`gym-tracker-weights-${stamp()}.csv`, weightsToCsv(data.weights), 'text/csv');
    downloadText(`gym-tracker-sets-${stamp()}.csv`, workoutsToCsv(data.workouts, data.exercises), 'text/csv');
    toast('CSV files downloaded', 'success');
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    const result = parseBackup(await file.text());
    if (fileRef.current) fileRef.current.value = '';
    if (!result.ok) {
      toast(result.error, 'error');
      return;
    }
    setPendingImport(result.data);
  }

  async function confirmImport() {
    if (!pendingImport) return;
    try {
      await repos.backup.importAll(pendingImport);
      toast('Backup restored', 'success');
    } catch (e) {
      console.error(e);
      toast('Import failed — your existing data was not changed.', 'error');
    }
    setPendingImport(null);
  }

  async function confirmReset() {
    await repos.backup.resetAll();
    setResetOpen(false);
    setResetText('');
    toast('All data reset', 'success');
  }

  return (
    <Card>
      <CardTitle>Your data</CardTitle>
      <div className="grid grid-cols-2 gap-2">
        <Button variant="secondary" onClick={() => void exportJson()}>
          <DownloadIcon width={18} height={18} /> JSON
        </Button>
        <Button variant="secondary" onClick={() => void exportCsv()}>
          <DownloadIcon width={18} height={18} /> CSV
        </Button>
        <Button variant="secondary" className="col-span-2" onClick={() => fileRef.current?.click()}>
          <UploadIcon width={18} height={18} /> Import JSON backup
        </Button>
        <input
          ref={fileRef}
          type="file"
          accept="application/json,.json"
          className="hidden"
          onChange={(e) => void onFile(e.target.files?.[0])}
        />
        <Button variant="danger" className="col-span-2 mt-2" onClick={() => setResetOpen(true)}>
          <TrashIcon width={18} height={18} /> Reset all data
        </Button>
      </div>

      <ConfirmDialog
        open={pendingImport !== null}
        title="Replace all data?"
        confirmLabel="Replace"
        danger
        onCancel={() => setPendingImport(null)}
        onConfirm={() => void confirmImport()}
        message={
          pendingImport && (
            <p>
              This backup from {format(new Date(pendingImport.exportedAt), 'PP')} has{' '}
              {pendingImport.weights.length} weigh-ins,{' '}
              {pendingImport.workouts.filter((w) => w.status === 'completed').length} workouts and{' '}
              {pendingImport.splits.length} splits. Everything currently on this device will be replaced.
            </p>
          )
        }
      />

      <ConfirmDialog
        open={resetOpen}
        title="Reset all data?"
        confirmLabel="Delete everything"
        danger
        confirmDisabled={resetText.trim().toUpperCase() !== 'RESET'}
        onCancel={() => {
          setResetOpen(false);
          setResetText('');
        }}
        onConfirm={() => void confirmReset()}
        message={<p className="mb-3">This permanently deletes every workout, weigh-in, split and setting on this device. It can’t be undone. Export a backup first if you might want it back.</p>}
      >
        <TextInput label='Type "RESET" to confirm' value={resetText} onChange={(e) => setResetText(e.target.value)} autoComplete="off" />
      </ConfirmDialog>
      {toastView}
    </Card>
  );
}
