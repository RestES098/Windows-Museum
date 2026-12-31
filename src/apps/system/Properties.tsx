import React from 'react';
import { BaselineIcon } from '../../eras/baseline/icons';
import { useSystem } from '../../kernel/system';
import { VFS_IDS, getDisplayName, getDriveD, getNodeSizeBytes, getPath, useVFS } from '../../kernel/vfs';
import { useWindowManager } from '../../kernel/windowManager';

interface AppWindowProps {
  windowId: string;
  props: Record<string, unknown>;
}

export const Properties: React.FC<AppWindowProps> = ({ windowId, props }) => {
  const nodeId = typeof props.nodeId === 'string' ? props.nodeId : VFS_IDS.rootC;
  const era = useSystem((s) => s.era);
  const nodes = useVFS((s) => s.nodes);
  const close = useWindowManager((s) => s.close);

  const dDrive = getDriveD(era);
  const node =
    nodeId === VFS_IDS.rootD
      ? dDrive.drive
      : nodeId.startsWith('d-')
        ? dDrive.children.find((c) => c.id === nodeId)
        : nodes[nodeId];

  const isComputer = nodeId === VFS_IDS.computer;
  const title = isComputer ? 'System' : node ? getDisplayName(node, era) : 'Unknown';
  const sizeBytes = node && !isComputer ? getNodeSizeBytes(nodes, node.id) : 0;

  return (
    <div className="flex flex-col justify-between h-full p-4 text-xs">
      <div className="space-y-3">
        <div className="flex items-center gap-3 pb-3 border-b border-black/20">
          <BaselineIcon
            kind={
              isComputer
                ? 'computer'
                : node?.kind === 'drive'
                  ? 'drive-c'
                  : node?.kind === 'folder'
                    ? 'folder'
                    : 'text'
            }
            size={32}
          />
          <div className="font-bold text-sm truncate">{title}</div>
        </div>

        <div className="grid grid-cols-[90px_1fr] gap-y-2 gap-x-2">
          <span className="opacity-70">Type:</span>
          <span>
            {isComputer
              ? 'System Folder'
              : node?.kind === 'drive'
                ? 'Local / Optical Drive'
                : node?.kind === 'folder'
                  ? 'File Folder'
                  : `${(node?.fileType ?? 'text').toUpperCase()} File`}
          </span>

          <span className="opacity-70">Location:</span>
          <span className="truncate select-text">{getPath(nodes, nodeId, era)}</span>

          <span className="opacity-70">Size:</span>
          <span>{sizeBytes.toLocaleString()} bytes</span>

          {node && (
            <>
              <span className="opacity-70">Created:</span>
              <span>{new Date(node.createdAt).toLocaleString()}</span>
              <span className="opacity-70">Modified:</span>
              <span>{new Date(node.modifiedAt).toLocaleString()}</span>
            </>
          )}
        </div>
      </div>

      <div className="flex justify-end pt-2">
        <button type="button" onClick={() => void close(windowId)} className="win-btn min-w-[76px]">
          OK
        </button>
      </div>
    </div>
  );
};
