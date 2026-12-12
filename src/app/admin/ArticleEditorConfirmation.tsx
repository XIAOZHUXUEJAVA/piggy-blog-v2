'use client';

import { Description, Dialog, DialogBackdrop, DialogPanel, DialogTitle } from '@headlessui/react';
import { NotebookPen, Trash2 } from 'lucide-react';
import { useTranslations } from 'next-intl';
import admin from './Admin.module.css';
import styles from './ArticleEditorConfirmation.module.css';

export type Confirmation = {
  label: string;
  run: () => void;
  deleteTitle?: string;
};

interface Props {
  confirmation: Confirmation | null;
  onClose: () => void;
  onConfirm: (run: () => void) => void;
}

export default function ArticleEditorConfirmation({ confirmation, onClose, onConfirm }: Props) {
  const t = useTranslations('Admin.editor');

  if (!confirmation) return null;

  return (
    <Dialog open onClose={onClose} className={styles.draftDialog} role="alertdialog">
      <DialogBackdrop className={styles.draftBackdrop} />
      <div className={styles.draftDialogPosition}>
        <DialogPanel className={`paper-reading post-article ${styles.draftPanel}`}>
              <div className={styles.draftHeading}>
                <span className={styles.draftIcon}>
                  {confirmation.deleteTitle ? <Trash2 size={20} aria-hidden="true" /> : <NotebookPen size={20} aria-hidden="true" />}
                </span>
                <DialogTitle className={styles.draftTitle}>{t(confirmation.deleteTitle ? 'deleteTitle' : 'replaceTitle')}</DialogTitle>
              </div>
              <Description className={`${admin.description} ${styles.draftDescription}`}>
                {confirmation.deleteTitle
                  ? t('deleteDescription', { title: confirmation.deleteTitle })
                  : t('replaceDescription')}
              </Description>
              <div className={styles.draftActions}>
                <button type="button" className="paper-button" data-autofocus onClick={onClose}>
                  {t(confirmation.deleteTitle ? 'cancel' : 'keepDraft')}
                </button>
                <button type="button" className={`paper-button ${confirmation.deleteTitle ? styles.danger : admin.primary}`}
                  onClick={() => onConfirm(confirmation.run)}>
                  {confirmation.label}
                </button>
              </div>
        </DialogPanel>
      </div>
    </Dialog>
  );
}
