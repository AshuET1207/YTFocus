# Study Mode for YouTube: install guide

Study Mode keeps YouTube a place to learn. It can hide Shorts, recommendations
and comments, keep a study list, let you take notes that jump to the right
moment in a video, show your time on YouTube today, and ask "Why are you here?"
before it lets you in.

You need **Google Chrome** (or Edge or Brave, which work the same way). This
takes about 3 minutes. You don't need to be technical.

## 1. Unzip it to a permanent place

1. Find the file you were sent: `yt-study-vX.Y.Z.zip`.
2. Make a folder somewhere it will stay, for example `Documents/StudyMode`.
   **Don't use Downloads or the Desktop.** Chrome reads the extension from this
   folder every time it starts. If you move or delete it, the extension stops
   working.
3. Unzip the file into that folder:
   - **Windows:** right-click the zip, choose **Extract All…**, and pick the folder.
   - **Mac:** double-click the zip, then move the unzipped folder to Documents.
4. Open the folder. You should see a file called `manifest.json` straight away.
   If you only see another folder, open that one instead. It's the one you'll
   pick in step 3.

![The unzipped folder with manifest.json](img/01-folder.png)

## 2. Turn on Developer mode

1. In Chrome's address bar, type `chrome://extensions` and press Enter.
   (Edge: `edge://extensions`. Brave: `brave://extensions`.)
2. Switch on **Developer mode** (top right).

![Developer mode switch](img/02-devmode.png)

This is needed because the extension isn't in the Chrome Web Store. It's safe.
The switch only allows you to add extensions from a folder.

## 3. Load the extension

1. Click **Load unpacked** (top left).
2. Choose the folder that contains `manifest.json`, then click **Select Folder**.
3. "Study Mode for YouTube" now appears in the list.

![Load unpacked button](img/03-load.png)

**If you see "Manifest file is missing or unreadable":** you picked a folder
one level too high or too low. Pick the one that contains `manifest.json`.

## 4. Pin it and try it

1. Click the puzzle-piece icon in Chrome's toolbar and click the **pin** next to
   Study Mode, so its blue icon stays visible.
2. Open <https://www.youtube.com>. You'll see a full-screen **"Why are you here?"**
   page. Type what you're there to do (at least 3 characters) and press Enter.
   YouTube unlocks for 60 minutes.

![The Why are you here page](img/04-gate.png)

If the page was already open when you installed, refresh it.

## What to expect

- **The gate.** Every 60 minutes YouTube locks again and asks the question again.
  It is a speed bump and not a wall, so it works because you chose to use it.
- **The switches.** Click the toolbar icon to hide Shorts, recommendations and
  comments. They take effect immediately.
- **Study list.** On any video, click **+ Add to study list**. Open your list
  from the toolbar icon, with **Open study library**.
- **Notes.** Under the video, type a note. It is saved at the moment you
  *started* typing. Click a note any time to jump back to that moment. Notes for
  other videos are under **All videos**.
- **Time today.** The toolbar icon shows how long you have spent on YouTube today.
  It counts only while the tab is visible and in use.
- **Lock now.** The toolbar icon has a **Lock now** button to end your session early.

Everything is stored **on your computer only**. Nothing is uploaded.

## Back up your notes

The library page has **Export backup** and **Import backup** buttons. Export now
and then. If you **remove** the extension, Chrome deletes its data with it.

## Updating

When you get a new zip:
1. Unzip it into the **same folder**, and agree to replace the files.
2. Go to `chrome://extensions` and click the circular **reload** arrow on the
   Study Mode card.
3. Refresh any open YouTube tabs.

Your notes and settings are kept. **Don't move the folder to a new location**
(Chrome treats that as a different extension and you'd start empty). If you
must, export a backup first and import it afterwards.

## Uninstalling

**Export a backup first** if you want to keep your notes. Then go to
`chrome://extensions`, click **Remove** on Study Mode, and delete the folder.

## Troubleshooting

**Chrome shows "Disable developer mode extensions" when it starts.**
This is a normal Chrome reminder for extensions loaded from a folder. Click the
**✕** (or "Cancel") and keep the extension. Don't click "Disable".

**The extension disappeared after I moved or deleted the folder.**
Put the folder back where it was, then click **Reload** on the card. If you
deleted it, unzip again and repeat step 3. Your old notes are gone unless you
exported a backup.

**YouTube looks blank for a moment, or shows a blank page.**
Wait 2 seconds. If it stays blank, refresh the page. If that doesn't fix it,
turn the extension off and on again at `chrome://extensions`.

**It says "The extension was updated. Reload this page to continue."**
Refresh the YouTube tab.

**Something isn't hidden (a Shorts shelf or comments still show).**
YouTube changes its page layout from time to time, and the extension may need an
update. Ask whoever sent you the extension for a newer version.

**"Time today" stays at 0.**
It counts only when the YouTube tab is visible, in use, and unlocked. Click
on the page and wait about 15 seconds.

**Nothing in the list works, or I get an error on the extensions page.**
Click **Errors** on the Study Mode card and send a screenshot to whoever sent
you the extension.