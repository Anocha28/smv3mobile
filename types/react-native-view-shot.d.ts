declare module 'react-native-view-shot' {
    import { ReactElement } from 'react';

    export interface ViewShotOptions {
        width?: number;
        height?: number;
        format?: 'png' | 'jpg' | 'webm' | 'raw';
        quality?: number;
        result?: 'tmpfile' | 'base64' | 'data-uri' | 'zip-base64';
        snapshotContentContainer?: boolean;
        useRenderInContext?: boolean;
    }

    export function captureScreen(options?: ViewShotOptions): Promise<string>;
    export function captureRef<T>(
        viewRef: React.RefObject<T> | ReactElement | number,
        options?: ViewShotOptions
    ): Promise<string>;

    export default class ViewShot extends React.Component<ViewShotOptions & { children?: React.ReactNode; style?: any; onCapture?: (uri: string) => void; captureMode?: 'mount' | 'continuous' | 'update' }> {
        capture(): Promise<string>;
    }
}
