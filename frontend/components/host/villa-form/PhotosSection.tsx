"use client";

import { ChangeEvent, useRef, useState } from "react";
import Icon from "@/components/site/Icon";
import Photo from "@/components/site/Photo";
import type { HostAnswer } from "@/lib/api/host-server";
import { useI18n } from "@/lib/i18n/PreferencesProvider";
import { MAX_PHOTOS, MIN_PHOTOS, withCover } from "@/lib/listing";
import { shrinkPhoto } from "@/lib/photo-file";
import FormSection, { SectionProps } from "./FormSection";

interface Props extends SectionProps {
  /** Sends one photo to the server and answers with its address. */
  upload: (photo: Blob) => Promise<HostAnswer<{ url: string }>>;
}

export default function PhotosSection({ draft, change, problems, isNew, upload }: Props) {
  const { t, server } = useI18n();
  const { photos } = draft;
  const picker = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<{ n: number; total: number } | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [said, setSaid] = useState("");

  const add = async (event: ChangeEvent<HTMLInputElement>) => {
    const chosen = [...(event.target.files ?? [])];
    event.target.value = ""; // so the same photo can be chosen again
    const files = chosen.slice(0, MAX_PHOTOS - photos.length);
    const failed: string[] = files.length < chosen.length ? [t("form.photosFull", { n: MAX_PHOTOS })] : [];
    setErrors(failed);

    // One after the other: phones have little memory, and the order stays as chosen.
    for (const [i, file] of files.entries()) {
      setProgress({ n: i + 1, total: files.length });
      let photo: Blob;
      try {
        photo = await shrinkPhoto(file);
      } catch {
        failed.push(t("form.photoUnread", { file: file.name }));
        continue;
      }
      const answer = await upload(photo).catch((): HostAnswer<{ url: string }> => ({ ok: false }));
      if (answer.ok) change((now) => ({ photos: [...now.photos, answer.url] }));
      else failed.push(answer.message ? server(answer.message) : t("form.photoFailed", { file: file.name }));
    }
    setProgress(null);
    setErrors([...new Set(failed)]);
  };

  const makeCover = (photo: string, n: number) => {
    change({ photos: withCover(photos, photo) });
    setSaid(t("form.coverNow", { n }));
  };
  const remove = (photo: string) => {
    change((now) => ({ photos: now.photos.filter((other) => other !== photo) }));
    // The button that was pressed is gone.
    picker.current?.focus();
  };

  return (
    <FormSection
      name="photos"
      title={t("form.photos")}
      text={isNew ? t("form.photosText", { n: MIN_PHOTOS }) : t("form.photosLive")}
      problem={problems.photos}
    >
      <ul className="vk-form-photos">
        {photos.map((photo, i) => (
          <li key={photo}>
            {i === 0 ? (
              <>
                <Photo src={photo} alt={t("form.coverAlt")} sizes="(max-width: 760px) 100vw, 420px" />
                <span className="vk-label">{t("form.cover")}</span>
              </>
            ) : (
              <button type="button" aria-label={t("form.makeCover", { n: i + 1 })} onClick={() => makeCover(photo, i + 1)}>
                <Photo src={photo} alt="" sizes="(max-width: 760px) 50vw, 200px" />
              </button>
            )}
            <button type="button" className="vk-round" aria-label={t("form.remove", { n: i + 1 })} onClick={() => remove(photo)}>
              <Icon name="close" size={20} />
            </button>
          </li>
        ))}
        {photos.length < MAX_PHOTOS && (
          <li className="vk-form-add">
            <input
              ref={picker}
              id="form-photos-file"
              type="file"
              accept="image/*"
              multiple
              disabled={progress !== null}
              onChange={add}
              aria-label={t("form.addPhotos")}
            />
            <span aria-hidden="true">
              <Icon name="plus" size={28} />
              <b>{progress ? t("form.adding", progress) : t("form.addPhotos")}</b>
              <small>
                {isNew && photos.length < MIN_PHOTOS
                  ? t("form.photosMore", { n: photos.length, total: MIN_PHOTOS })
                  : t("form.photosRoom", { n: photos.length, total: MAX_PHOTOS })}
              </small>
              {progress && <progress value={progress.n - 0.5} max={progress.total} />}
            </span>
          </li>
        )}
      </ul>
      {errors.length > 0 && (
        <div className="vk-error" role="alert">
          {errors.map((error) => <p key={error}>{error}</p>)}
        </div>
      )}
      <p className="vk-only-read" role="status">{progress ? t("form.adding", progress) : said}</p>
    </FormSection>
  );
}
