import { NativeModules, Platform } from 'react-native';
import * as Print from 'expo-print';
import * as FileSystem from 'expo-file-system/legacy';
import { createClassicHtmlPrinter } from './classicHtmlPrinterCore.js';

export const printClassicHtmlToFile = createClassicHtmlPrinter({
  platform: Platform.OS,
  nativeModule: NativeModules.MetraPdf,
  expoPrint: (options) => Print.printToFileAsync(options),
  removeFile: (uri) => FileSystem.deleteAsync(uri, { idempotent: true }),
});
