/**
 * External share target endpoints enum
 */
export enum SocialShareEnum {
  MESSENGER = "https://www.facebook.com/dialog/send",
  TELEGRAM = "https://t.me/share/url",
  WHATSAPP = "https://api.whatsapp.com/send",
}

/**
 * Format share URLs for external messaging apps
 */
export function formatSocialShareUrl(
  platform: SocialShareEnum,
  params: { url: string; text?: string; appId?: string },
): string {
  switch (platform) {
    case SocialShareEnum.MESSENGER: {
      const searchParams = new URLSearchParams({
        link: params.url,
        app_id: params.appId || "291494419107518",
        redirect_uri: params.url,
      });
      return `${SocialShareEnum.MESSENGER}?${searchParams.toString()}`;
    }

    case SocialShareEnum.TELEGRAM: {
      const searchParams = new URLSearchParams({
        url: params.url,
        ...(params.text ? { text: params.text } : {}),
      });
      return `${SocialShareEnum.TELEGRAM}?${searchParams.toString()}`;
    }

    case SocialShareEnum.WHATSAPP: {
      const body = params.text ? `${params.text}\n${params.url}` : params.url;
      const searchParams = new URLSearchParams({
        text: body,
      });
      return `${SocialShareEnum.WHATSAPP}?${searchParams.toString()}`;
    }

    default:
      return params.url;
  }
}
