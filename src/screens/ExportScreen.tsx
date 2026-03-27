import { router } from 'expo-router';
import { captureRef } from 'react-native-view-shot';
import { useRef, useState } from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';

import ProcessedPhoto from '@/components/editor/ProcessedPhoto';
import ScreenContainer from '@/components/common/ScreenContainer';
import { colors, radius, spacing, typography } from '@/constants/theme';
import { presets } from '@/data/presets';
import { useAppColors } from '@/hooks/useAppColors';
import { useImageAspectRatio } from '@/hooks/useImageAspectRatio';
import { downloadDataUriOnWeb, downloadEditedImageOnWeb, downloadImageOnWeb, downloadImageUriOnWeb, saveImageToGallery } from '@/services/exportService';
import { useEditorStore } from '@/store/editorStore';

type ExportStatus = 'idle' | 'exporting' | 'saving' | 'success' | 'error' | 'denied';

export default function ExportScreen() {
  const appColors = useAppColors();
  const image = useEditorStore((state) => state.image);
  const adjustments = useEditorStore((state) => state.adjustments);
  const hslAdjustments = useEditorStore((state) => state.hslAdjustments);
  const grainType = useEditorStore((state) => state.grainType);
  const selectedPresetId = useEditorStore((state) => state.selectedPresetId);
  const selectedLutId = useEditorStore((state) => state.selectedLutId);
  const presetIntensity = useEditorStore((state) => state.presetIntensity);
  const appendRecentImages = useEditorStore((state) => state.appendRecentImages);

  const [exportStatus, setExportStatus] = useState<ExportStatus>('idle');
  const [message, setMessage] = useState<string | null>(null);
  const previewRef = useRef<View>(null);

  const selectedTone = presets.find((item) => item.id === selectedPresetId)?.previewTone ?? '#E8E5DF';
  const imageAspectRatio = useImageAspectRatio(image.uri);

  const handleSave = async () => {
    if (!previewRef.current || !image.uri || exportStatus === 'exporting' || exportStatus === 'saving') {
      return;
    }

    setExportStatus('exporting');
    setMessage('Exportando resultado...');

    try {
      if (Platform.OS === 'web') {
        const filename = `island-cam-${Date.now()}.jpg`;
        let captureFailed = false;

        try {
          const captured = await captureRef(previewRef.current, {
            format: 'jpg',
            quality: 1,
            result: 'data-uri'
          });

          if (typeof captured === 'string' && captured.length > 0) {
            const captureResult = captured.startsWith('data:image/')
              ? downloadDataUriOnWeb(captured, filename)
              : downloadImageOnWeb(captured, filename);

            if (captureResult.status === 'success') {
              if (captureResult.uri) {
                appendRecentImages([captureResult.uri]);
              }
              setExportStatus('success');
              setMessage('Descarga iniciada con la imagen editada.');
              return;
            }
          }
        } catch {
          captureFailed = true;
        }

        const editedResult = await downloadEditedImageOnWeb({
          uri: image.uri,
          filename,
          adjustments,
          hslAdjustments,
          selectedPresetId,
          presetIntensity,
          grainType
        });

        if (editedResult.status === 'success') {
          if (editedResult.uri) {
            appendRecentImages([editedResult.uri]);
          }
          setExportStatus('success');
          setMessage(
            captureFailed && selectedLutId !== 'identity'
              ? 'Descarga iniciada. Si notas diferencia de LUT, guarda de nuevo.'
              : 'Descarga iniciada con la imagen editada.'
          );
        } else {
          const originalResult = await downloadImageUriOnWeb(image.uri, filename);
          if (originalResult.status === 'success') {
            if (originalResult.uri) {
              appendRecentImages([originalResult.uri]);
            }
            setExportStatus('success');
            setMessage('Descarga iniciada con la foto original.');
          } else {
            setExportStatus('error');
            setMessage('No se pudo guardar la imagen. Intenta de nuevo.');
          }
        }
        return;
      }

      const captureUri = await captureRef(previewRef, {
        format: 'jpg',
        quality: 1,
        result: 'tmpfile'
      });

      setExportStatus('saving');
      setMessage('Guardando en galeria...');

      const saveResult = await saveImageToGallery(captureUri);
      if (saveResult.status === 'success' && saveResult.uri) {
        appendRecentImages([saveResult.uri]);
      }
      setExportStatus(saveResult.status);
      setMessage(saveResult.message);
    } catch {
      setExportStatus('error');
      setMessage('No se pudo exportar la imagen en este momento.');
    }
  };

  const primaryLabel =
    exportStatus === 'exporting'
      ? 'Exportando...'
      : exportStatus === 'saving'
        ? 'Guardando...'
        : Platform.OS === 'web'
          ? 'Descargar imagen'
          : 'Guardar en galeria';

  return (
    <ScreenContainer>
      <View style={styles.content}>
        <Text style={[styles.title, { color: appColors.textPrimary }]}>Guardar</Text>
        <Text style={[styles.subtitle, { color: appColors.textSecondary }]}> 
          {Platform.OS === 'web'
            ? 'Exporta y descarga el resultado editado en tu navegador.'
            : 'Exporta y guarda el resultado final en tu galeria.'}
        </Text>
      </View>

      <View ref={previewRef} collapsable={false}>
        <ProcessedPhoto
          imageUri={image.uri}
          tone={selectedTone}
          aspectRatio={imageAspectRatio}
          adjustments={adjustments}
          hslAdjustments={hslAdjustments}
          grainType={grainType}
          selectedPresetId={selectedPresetId}
          selectedLutId={selectedLutId}
          presetIntensity={presetIntensity}
          placeholderText="Importa una fotografia antes de exportar"
        />
      </View>

      {message ? (
        <Text
          style={[
            styles.feedback,
            (exportStatus === 'error' || exportStatus === 'denied') && styles.error,
            exportStatus === 'success' && styles.success
          ]}
        >
          {message}
        </Text>
      ) : null}

      <View style={styles.actions}>
        <Pressable
          style={[
            styles.primaryButton,
            { backgroundColor: appColors.accent },
            (!image.uri || exportStatus === 'exporting' || exportStatus === 'saving') && styles.disabledButton
          ]}
          onPress={handleSave}
          disabled={!image.uri || exportStatus === 'exporting' || exportStatus === 'saving'}
        >
          <Text style={[styles.primaryButtonText, { color: appColors.glassTextOnDark }]}>{primaryLabel}</Text>
        </Pressable>

        <Pressable
          style={[
            styles.secondaryButton,
            styles.glassButton,
            { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight }
          ]}
          onPress={() => router.push('/editor')}
        >
          <Text style={[styles.secondaryButtonText, { color: appColors.textPrimary }]}>Volver al editor</Text>
        </Pressable>

        <Pressable
          style={[
            styles.secondaryButton,
            styles.glassButton,
            { borderColor: appColors.glassBorder, backgroundColor: appColors.glassLight }
          ]}
          onPress={() => router.push('/library')}
        >
          <Text style={[styles.secondaryButtonText, { color: appColors.textPrimary }]}>Ir a biblioteca</Text>
        </Pressable>

        <Text style={[styles.helperText, { color: appColors.textSecondary }]}> 
          {Platform.OS === 'web'
            ? 'La descarga se guarda en la carpeta predeterminada del navegador.'
            : 'Se guardara en tu galeria dentro del album Island Cam.'}
        </Text>
      </View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  content: {
    marginBottom: spacing.lg,
    gap: spacing.sm
  },
  title: {
    ...typography.title
  },
  subtitle: {
    ...typography.body
  },
  feedback: {
    ...typography.caption,
    color: colors.textSecondary,
    textTransform: 'uppercase',
    letterSpacing: 1.1,
    marginTop: spacing.md,
    textAlign: 'center'
  },
  success: {
    color: '#5F6F59'
  },
  error: {
    color: '#8E6A5D'
  },
  actions: {
    marginTop: spacing.xl,
    gap: spacing.md
  },
  primaryButton: {
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md
  },
  disabledButton: {
    opacity: 0.45
  },
  primaryButtonText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.3
  },
  secondaryButton: {
    borderRadius: radius.pill,
    borderWidth: 0.5,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing.md
  },
  glassButton: {
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 18,
    elevation: 2
  },
  secondaryButtonText: {
    ...typography.caption,
    textTransform: 'uppercase',
    letterSpacing: 1.2
  },
  helperText: {
    ...typography.caption,
    textAlign: 'center',
    letterSpacing: 0.8,
    textTransform: 'none'
  }
});

