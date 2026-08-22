
export const triggerDownload = (url: string, fileName: string) => {
  if (!url) return;
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};
