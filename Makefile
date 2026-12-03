IMAGE ?= us-central1-docker.pkg.dev/julian-modesto/julianvmodesto-web/julianvmodesto-web

bake_image:
	docker build -t $(IMAGE) .

push_image:
	docker push $(IMAGE)

run: bake_image push_image
	gcloud run deploy julianvmodesto-web \
		--image $(IMAGE) \
		--region us-central1 \
		--cpu 1 \
		--memory 512Mi \
		--min-instances 0 \
		--max-instances 3 \
		--concurrency 100 \
		--allow-unauthenticated

clean:
	gcloud run revisions list \
		--platform managed \
		--region us-central1 \
		--service julianvmodesto-web \
		--format=json  | \
		jq '.[] | select(.status.conditions[] | select(.type == "Active") | .status == "False") | .metadata.name' -r | \
		xargs -rn 1 gcloud run revisions delete --platform managed --region us-central1 --quiet

