# links
title step should be a clickable button to title here: No publishing data was entered. It can be added in the Title step.
backup step should have a clickable button here to language here: Choose the original language first, then its glossary can be used here.
in the backup steps, put the original above the translation, so the order makes more sense

# import
when you import folders, it's not clear what translation is selected and what you work with... so if any translation is selected when you import, stay on it...otherwise select the uppermost translation

# translation order
the folders and translations need up and down arrows to be able to change their order

# mobile button titles
when hovering the mouse on mobile view in browser i want to see what functions the buttons have with a tooltip, or if possible the builtin browser title tooltip

# simple mode
make simple mode default, an icon in between light dark mode and info
the button toggles into advanced mode
in simple mode the dictionary import button is hidden, as well as the export button in the sidebar

# Rename Folder
When you click a folder, its global settings (use these settings for all X in the folder) should be available, as well as rename it. When you click the folder step, the current folder should be in the input area, and making changes there should ask if user wants to rename folder, move to that folder, or cancel. Clicking an existing other folder means move there.

# Dictionary
Custom fields are per language translated from? Maybe, depends if it's complicated.
Can't delete empty dict, even though the ui says the dict will be created when there are words.
it Importing a dictionary should be done from the same import button that already exists in the sidebar, which can import tsv file and should, if trivial, automatically differentiate translation files from dictionary files, or otherwise ask the user in a dialog.
Importing a dictionary should use the same rules as importing a project, being able to tick and select words and translations to import.

# Later
# Languages
Clicking Done when a source language is written but not added removes it. Make it add it. Multiple to-languages can be added, which doesn't make sense. When a to-language is selected make its button highlighted as well as the text inserted in the input.

## Bottom menu
The bottom left menu is hard coded, but should be derived from a json in another repo.

## Zip
Investigate how difficult it would be to save as .zip instead of json. In case of .zip, also some version control could be there. Like daily backups, so once a save happens on a different date than the prev a new file is created, keeping backups 7 days back in the zip.

## automatic backup
create a placeholder, collapsed by default, with instructions for a sign in, google cloud api key etc for automatically creating spreadsheets of the translations and dictionaries, as well as google docs with finished translations
