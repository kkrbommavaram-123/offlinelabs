#!/usr/bin/env python3
"""Uploads all labs to Kolibri Studio as one channel, or updates the channel that is there.

    node offlinelabs-site/build.js          # writes offlinelabs-site/kolibri/
    pip install ricecooker==0.8.0
    python offlinelabs-site/tools/kolibri_channel.py --token=<Studio API token>

Add "dryrun" to check everything without uploading. The GitHub workflow "Kolibri channel"
runs the same steps. See offlinelabs-site/SCHOOL-SERVERS.md.
"""
import json
import os

# One file at a time: with five, ricecooker 0.8.0 reports shared pictures as failed, and in 2 of 15 trial runs it stopped
# with an error (pull request 193). It reads this when it is imported.
os.environ["TASK_THREADS"] = "1"

from le_utils.constants import licenses
from le_utils.constants.labels import learning_activities, levels, resource_type, subjects
from ricecooker.chefs import SushiChef
from ricecooker.classes.files import HTMLZipFile
from ricecooker.classes.licenses import get_license
from ricecooker.classes.nodes import ChannelNode, HTML5AppNode, TopicNode

FOLDER = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "kolibri")
SUBJECT = {"chemistry": subjects.CHEMISTRY, "physics": subjects.PHYSICS, "biology": subjects.BIOLOGY}
# Children's benches are for ages 8 to 15, the others for board practicals in Classes 10 to 12.
YOUNG = [levels.UPPER_PRIMARY, levels.LOWER_SECONDARY]
OLDER = [levels.UPPER_SECONDARY]
LICENCES = {"CC BY 4.0": licenses.CC_BY}


def at(name):
    return os.path.join(FOLDER, name)


class OfflineLabsChef(SushiChef):
    # Never change these two, or the id of a lab: Studio uses them to find the channel and update it.
    channel_info = {
        "CHANNEL_SOURCE_DOMAIN": "offlinelabs.org",
        "CHANNEL_SOURCE_ID": "offlinelabs",
        "CHANNEL_TITLE": "Offline Labs",
        "CHANNEL_LANGUAGE": "mul",
    }

    def get_channel(self, **kwargs):
        with open(at("channel.json"), encoding="utf-8") as f:
            self.data = json.load(f)
        return ChannelNode(
            source_domain=self.channel_info["CHANNEL_SOURCE_DOMAIN"],
            source_id=self.channel_info["CHANNEL_SOURCE_ID"],
            title=self.data["title"],
            description=self.data["description"],
            language=self.channel_info["CHANNEL_LANGUAGE"],
            thumbnail=at(self.data["icon"]),
        )

    def construct_channel(self, **kwargs):
        channel = self.get_channel(**kwargs)
        credit = self.data["licence"]["credit"]
        licence = get_license(LICENCES[self.data["licence"]["id"]], copyright_holder=credit)
        for folder in self.data["folders"]:
            labs = [lab for lab in self.data["labs"] if lab["folder"] == folder["id"]]
            if not labs:
                continue
            topic = TopicNode(source_id=folder["id"], title=folder["title"], language="mul")
            channel.add_child(topic)
            for lab in labs:
                topic.add_child(
                    HTML5AppNode(
                        source_id=lab["id"],
                        title=lab["title"],
                        description=lab["description"],
                        license=licence,
                        author=credit,
                        provider=credit,
                        language="mul",
                        thumbnail=at(lab["picture"]),
                        files=[HTMLZipFile(at(lab["file"]))],
                        grade_levels=YOUNG if folder["id"] == "young" else OLDER,
                        categories=[SUBJECT.get(folder["id"], subjects.SCIENCES)],
                        learning_activities=[learning_activities.EXPLORE, learning_activities.PRACTICE],
                        resource_types=[resource_type.ACTIVITY],
                    )
                )
        return channel


if __name__ == "__main__":
    OfflineLabsChef().main()
