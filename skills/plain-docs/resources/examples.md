# Example: one doc, cut end to end

A README section as AI tends to write it, then the same facts after the cut ladder and the sound list. No facts added. Two claims cut: neither had a source ("Industry experts widely agree", "countless teams").

## Before (257 words)

> ## Introduction
>
> Welcome to TaskRunner, a powerful, cutting-edge, and robust task scheduling platform designed to streamline and revolutionise the way modern teams handle background jobs in today's fast-paced development landscape. TaskRunner is not just a scheduler, it is a complete job orchestration ecosystem that plays a crucial role in helping countless teams unlock seamless, effortless productivity.
>
> In this section, we will dive deep into what makes TaskRunner truly special and explore the comprehensive feature set that sets it apart from the competition.
>
> TaskRunner leverages a sophisticated architecture in which jobs are defined, then enqueued, then processed by workers, and finally their results are stored for later inspection. This powerful pipeline ensures that your jobs are handled with care at every stage of their lifecycle, symbolising our commitment to reliability, scalability, and performance.
>
> Getting started with TaskRunner is incredibly simple and intuitive. First, install the package using the following command:
>
> ```bash
> npm install taskrunner
> ```
>
> Once that is done, you can add a job and start the runner, as the following comprehensive example demonstrates:
>
> ```js
> runner.add("send-email", { to: "a@b.com" });
> runner.start();
> ```
>
> It is important to note that jobs run once. If you happen to have a job that must never be lost, it is highly recommended that you store it yourself before adding it.
>
> Industry experts widely agree that background processing is an essential cornerstone of modern application development, and TaskRunner stands proudly at the forefront of this exciting space.
>
> In summary, TaskRunner is a scheduler that runs your jobs in the background so your app does not have to wait for them. And that is the real power of TaskRunner.

## After (34 words)

> # TaskRunner
>
> TaskRunner runs jobs in the background, so your app does not wait for them.
>
> ```
> your code -> queue -> worker -> result store
> ```
>
> ## Run it
>
> ```bash
> npm install taskrunner
> ```
>
> ```js
> runner.add("send-email", { to: "a@b.com" });
> runner.start();
> ```
>
> ## Limits
>
> Jobs run once. If a job must never be lost, store it yourself before adding it.

## What changed

```
cut      "Introduction" heading and welcome        said nothing
cut      importance claims (no source)             rung 1, sound: borrowed authority
cut      last paragraph                            its one fact became line 1
picture  the architecture paragraph                became the 4 box flow
moved    nothing                                   no layer 5 needed
kept     install, the working example, the limit   the never cut list
words    257 -> 34, code not counted
```

The word counts come from `scripts/check-trim.mjs`, run on these two versions. It found no new number, code or link.

Layers check: 1 is line one. 2 is the flow. 3 is "Run it", example first. 4 is "Limits". 5 dropped, nothing needs it.

## Trim report format

End every trim with this shape, short:

```
Cut:     <section or claim> (<rung or tell>)
Cut:     ...
Moved:   <what went to layer 5, or "nothing">
Kept:    <never cut items touched, or "no change">
Words:   <before> -> <after>
Gaps:    <facts the source was missing, or "none">
Check:   <the last line of check-trim.mjs, plus any LOOK line you kept and why>
```
