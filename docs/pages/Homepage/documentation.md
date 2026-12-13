# Homepage

## Overview

The homepage is where the app starts. It asks whether you are a teacher or a student and sends you to that flow. There are no accounts or logins.

## Route

- Path: `/homepage`
- File: `app/pages/homepage.vue`
- `/` (`app/pages/index.vue`) redirects here.

## Features

- **Title**: "Stronger Twister"
- **Teacher Button**: Goes to the teacher setup page, `/admin/setup`
- **Student Button**: Goes to the student join page, `/player/join`

## Components Used

- Plain HTML buttons with scoped CSS (white rounded cards on the butter-yellow background)

## Implementation Details

Each button calls `navigateTo()` in its click handler. Every other page except the card page has a `HomeButton` in the top-left corner that comes back here; the lobbies and the game page ask for confirmation first.

## Navigation

- Teacher → [Game Settings (Teacher)](<../Game%20Settings%20(Teacher)/documentation.md>)
- Student → [Game Settings (Student)](<../Game%20Settings%20(Student)/documentation.md>)
