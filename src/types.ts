export interface FileItem {
  name: string;
  isDirectory: boolean;
  size: number;
  mtime: string;
}

export interface DirectoryContent {
  path: string;
  parent: string;
  items: FileItem[];
}

export interface CustomButtons {
  [category: string]: {
    [name: string]: string;
  };
}

export interface ConsoleLog {
  type: 'info' | 'error' | 'command';
  message: string;
  timestamp: string;
}

export interface SysInfo {
  platform: string;
  release: string;
  arch: string;
  cpus: number;
  totalMem: number;
  freeMem: number;
  hostname: string;
}
