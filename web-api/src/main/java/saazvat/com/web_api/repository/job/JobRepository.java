package saazvat.com.web_api.repository.job;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import saazvat.com.web_api.model.job.Job;

@Repository
public interface JobRepository extends JpaRepository<Job, Long> {
}
